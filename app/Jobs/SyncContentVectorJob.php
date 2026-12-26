<?php

namespace App\Jobs;

use App\IndexingStatus;
use App\Models\Concerns\IndexableContent;
use App\Models\ContentVector;
use App\Models\RagTelemetryLog;
use App\Services\Rag\EmbeddingService;
use App\Services\Rag\QdrantVectorService;
use App\Services\Rag\TextChunkerService;
use Carbon\CarbonInterface;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Ramsey\Uuid\Uuid;
use RuntimeException;
use Throwable;

class SyncContentVectorJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    /** @var array<int, int> */
    public array $backoff = [10, 30, 60];

    /** Moment the change was queued. Null for jobs queued before this existed. */
    public ?float $requestedAt = null;

    /**
     * @param  string  $contentType  Morph alias of the editorial model (news, agenda, ...).
     */
    public function __construct(
        public string $contentType,
        public int $contentId,
    ) {
        $this->requestedAt = microtime(true);
    }

    public function handle(
        TextChunkerService $chunker,
        EmbeddingService $embedder,
        QdrantVectorService $qdrant,
    ): void {
        $model = $this->modelClass();
        $content = $model::find($this->contentId);

        if (! $content instanceof IndexableContent) {
            return;
        }

        $operation = ContentVector::query()
            ->where('content_type', $this->contentType)
            ->where('content_id', $content->getKey())
            ->exists() ? 'indexing_update' : 'indexing_create';
        $startedAt = microtime(true);
        $queueWaitMs = $this->requestedAt !== null ? round(max(0, $startedAt - $this->requestedAt) * 1000, 2) : null;
        $preprocessMs = $embeddingMs = $vectorDbMs = null;
        $reference = "{$this->contentType}:{$content->getKey()}";

        $content->update(['indexing_status' => IndexingStatus::Processing->value]);

        try {
            $step = microtime(true);
            $chunks = $chunker->chunkDocument(
                $content->ragTitle(),
                $content->contentLabel(),
                $content->ragBody(),
                (int) config('rag.chunk_size'),
                (int) config('rag.chunk_overlap'),
            );
            $preprocessMs = $this->elapsedMs($step);

            $step = microtime(true);
            $vectors = $embedder->embed(array_column($chunks, 'text'));
            $embeddingMs = $this->elapsedMs($step);

            if (count($vectors) !== count($chunks)) {
                throw new RuntimeException('Jumlah vektor embedding tidak cocok dengan jumlah chunk.');
            }

            $qdrant->ensureCollectionExists((int) config('rag.qdrant.dimension'));

            $publishedAt = $content->getAttribute('published_at');
            $expiresAt = $content->getAttribute('expires_at');
            $farFuture = QdrantVectorService::NEVER_EXPIRES;
            $points = [];
            $rows = [];
            $keepKeys = [];
            $now = now();

            foreach ($chunks as $index => $chunk) {
                $key = "{$this->contentType}_{$content->getKey()}_chunk_{$index}";
                $pointId = Uuid::uuid5(Uuid::NAMESPACE_DNS, $key)->toString();
                $keepKeys[] = $key;

                $points[] = [
                    'id' => $pointId,
                    'vector' => $vectors[$index],
                    'payload' => [
                        'reference' => $reference,
                        'content_type' => $this->contentType,
                        'content_id' => $content->getKey(),
                        'deterministic_key' => $key,
                        'category' => $content->ragCategory(),
                        'title' => $content->ragTitle(),
                        'is_published' => (bool) $content->getAttribute('is_published')
                            && $publishedAt !== null,
                        'published_at_ts' => $publishedAt instanceof CarbonInterface
                            ? $publishedAt->timestamp
                            : $farFuture,
                        'expires_at_ts' => $expiresAt instanceof CarbonInterface
                            ? $expiresAt->timestamp
                            : $farFuture,
                        'chunk_text' => $chunk['text'],
                    ],
                ];

                $rows[] = [
                    'content_type' => $this->contentType,
                    'content_id' => $content->getKey(),
                    'deterministic_key' => $key,
                    'qdrant_point_id' => $pointId,
                    'chunk_index' => $index,
                    'chunk_text' => $chunk['text'],
                    'token_count' => $chunk['estimated_tokens'],
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }

            $step = microtime(true);

            // Upsert first so a previous index stays searchable if embedding or
            // the Qdrant write fails midway.
            if (! $qdrant->upsertPoints($points)) {
                throw new RuntimeException('Upsert vektor ke Qdrant gagal.');
            }

            if (! $qdrant->deleteReferencePointsExcept($this->contentType, $content->getKey(), $keepKeys)) {
                throw new RuntimeException('Gagal membersihkan chunk vektor lama di Qdrant.');
            }

            DB::transaction(function () use ($rows): void {
                ContentVector::query()
                    ->where('content_type', $this->contentType)
                    ->where('content_id', $this->contentId)
                    ->delete();
                ContentVector::insert($rows);
            });

            $vectorDbMs = $this->elapsedMs($step);

            $content->update([
                'indexing_status' => IndexingStatus::Indexed->value,
                'last_indexed_at' => now(),
            ]);
        } catch (Throwable $e) {
            $content->update(['indexing_status' => IndexingStatus::Failed->value]);

            throw $e;
        } finally {
            RagTelemetryLog::create([
                'operation_type' => $operation,
                'reference_id' => $reference,
                'chunk_size_config' => (int) config('rag.chunk_size'),
                'top_k_config' => null,
                'queue_wait_ms' => $queueWaitMs,
                'preprocess_ms' => $preprocessMs,
                'embedding_ms' => $embeddingMs,
                'vector_db_ms' => $vectorDbMs,
                'llm_generation_ms' => null,
                'total_latency_ms' => $this->elapsedMs($startedAt),
                'retrieved_keys' => null,
            ]);
        }
    }

    public function failed(?Throwable $exception): void
    {
        $class = Relation::getMorphedModel($this->contentType);

        if ($class !== null && is_subclass_of($class, Model::class)) {
            /** @var Model|null $content */
            $content = $class::find($this->contentId);

            if ($content !== null) {
                $content->update(['indexing_status' => IndexingStatus::Failed->value]);
            }
        }

        Log::error('SyncContentVectorJob gagal permanen.', [
            'content_type' => $this->contentType,
            'content_id' => $this->contentId,
            'error' => $exception?->getMessage(),
        ]);
    }

    /**
     * @return class-string<IndexableContent&Model>
     */
    private function modelClass(): string
    {
        /** @var class-string<IndexableContent&Model>|null $class */
        $class = Relation::getMorphedModel($this->contentType);

        if ($class === null) {
            throw new RuntimeException("Tipe konten tidak dikenal: {$this->contentType}");
        }

        return $class;
    }

    protected function elapsedMs(float $startedAt): float
    {
        return round((microtime(true) - $startedAt) * 1000, 2);
    }
}

<?php

namespace App\Jobs;

use App\Models\Concerns\IndexableContent;
use App\Models\ContentVector;
use App\Models\RagTelemetryLog;
use App\Services\Rag\EmbeddingService;
use App\Services\Rag\QdrantVectorService;
use App\Services\Rag\TextChunkerService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Foundation\Queue\Queueable;
use Ramsey\Uuid\Uuid;
use RuntimeException;
use Throwable;

class SyncContentVectorJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    /** @var array<int, int> */
    public array $backoff = [10, 30, 60];

    /**
     * @param  string  $contentType  Morph alias of the editorial model (news, agenda, …).
     */
    public function __construct(
        public string $contentType,
        public int $contentId,
    ) {}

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
        $preprocessMs = $embeddingMs = $vectorDbMs = null;

        $content->update(['indexing_status' => 'processing']);

        try {
            $step = microtime(true);
            $qdrant->deleteByReference($this->contentType, $content->getKey());
            ContentVector::query()
                ->where('content_type', $this->contentType)
                ->where('content_id', $content->getKey())
                ->delete();
            $text = $chunker->preprocess($content->ragTitle(), $content->ragCategory(), $content->ragBody());
            $chunks = $chunker->chunkText(
                $text,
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

            $reference = "{$this->contentType}:{$content->getKey()}";
            $points = [];
            $rows = [];
            $now = now();

            foreach ($chunks as $index => $chunk) {
                $key = "{$this->contentType}_{$content->getKey()}_chunk_{$index}";
                $pointId = Uuid::uuid5(Uuid::NAMESPACE_DNS, $key)->toString();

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
                        'is_published' => (bool) $content->getAttribute('is_published'),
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

            if (! $qdrant->upsertPoints($points)) {
                throw new RuntimeException('Upsert vektor ke Qdrant gagal.');
            }

            ContentVector::insert($rows);
            $vectorDbMs = $this->elapsedMs($step);

            $content->update(['indexing_status' => 'indexed', 'last_indexed_at' => now()]);
        } catch (Throwable $e) {
            $content->update(['indexing_status' => 'failed']);

            throw $e;
        } finally {
            RagTelemetryLog::create([
                'operation_type' => $operation,
                'reference_id' => $reference ?? "{$this->contentType}:{$this->contentId}",
                'chunk_size_config' => (int) config('rag.chunk_size'),
                'top_k_config' => null,
                'preprocess_ms' => $preprocessMs,
                'embedding_ms' => $embeddingMs,
                'vector_db_ms' => $vectorDbMs,
                'llm_generation_ms' => null,
                'total_latency_ms' => $this->elapsedMs($startedAt),
                'retrieved_keys' => null,
            ]);
        }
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

<?php

namespace App\Http\Controllers\Admin;

use App\ContentType;
use App\Http\Controllers\Controller;
use App\IndexingStatus;
use App\Jobs\SyncContentVectorJob;
use App\Jobs\SyncSiteKnowledgeJob;
use App\Models\Concerns\IndexableContent;
use App\Models\ContentVector;
use App\Models\RagTelemetryLog;
use App\Services\Rag\QdrantVectorService;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class RagController extends Controller
{
    public function index(Request $request): Response
    {
        $telemetryOperation = $request->query('operation');

        return Inertia::render('admin/rag/index', [
            'summary' => $this->summary(),
            'contents' => $this->contents(),
            'telemetry' => $this->telemetry(is_string($telemetryOperation) ? $telemetryOperation : null),
            'config' => [
                'chunk_size' => (int) config('rag.chunk_size'),
                'chunk_overlap' => (int) config('rag.chunk_overlap'),
                'top_k' => (int) config('rag.top_k'),
                'similarity_threshold' => (float) config('rag.similarity_threshold'),
                'min_score' => (float) config('rag.min_score'),
                'min_margin' => (float) config('rag.min_margin'),
            ],
        ]);
    }

    public function reindex(): RedirectResponse
    {
        $types = ContentType::cases();
        $queued = 0;

        foreach ($types as $type) {
            $class = $type->model();

            foreach ($class::query()->pluck('id') as $id) {
                SyncContentVectorJob::dispatch($type->value, (int) $id);
                $queued++;
            }
        }

        SyncSiteKnowledgeJob::dispatch();

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$queued} konten diantrekan untuk indeks ulang."]);

        return to_route('admin.rag.index');
    }

    public function reindexRecord(string $contentType, int $record): RedirectResponse
    {
        SyncContentVectorJob::dispatch($contentType, $record);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Konten diantrekan untuk indeks ulang.']);

        return to_route('admin.rag.index');
    }

    /**
     * @return array<string, mixed>
     */
    private function summary(): array
    {
        $types = ContentType::cases();

        $byStatus = [];

        foreach (IndexingStatus::cases() as $status) {
            $byStatus[$status->value] = array_sum(array_map(
                fn (ContentType $type): int => $type->model()::query()
                    ->where('indexing_status', $status->value)
                    ->count(),
                $types,
            ));
        }

        $chunks = (int) ContentVector::query()->count();
        $documents = (int) ContentVector::query()->distinct()->count('content_type');

        $chat = $this->latencyStats(['chat_query']);
        $indexing = $this->latencyStats(['indexing_create', 'indexing_update']);

        $chatTotal = (int) RagTelemetryLog::query()->where('operation_type', 'chat_query')->count();
        $chatRefused = (int) RagTelemetryLog::query()
            ->where('operation_type', 'chat_query')
            ->whereNull('llm_generation_ms')
            ->count();

        return [
            'chunks' => $chunks,
            'documents' => $documents,
            'total' => array_sum(array_map(fn (ContentType $type): int => $type->model()::query()->count(), $types)),
            'status' => $byStatus,
            'chat' => [
                ...$chat,
                'total' => $chatTotal,
                'refused' => $chatRefused,
                'answered' => $chatTotal - $chatRefused,
            ],
            'indexing' => $indexing,
            'qdrant' => $this->qdrantStatus(),
        ];
    }

    /**
     * @param  array<int, string>  $operations
     * @return array{avg_ms: float|null, p95_ms: float|null, count: int}
     */
    private function latencyStats(array $operations): array
    {
        $column = in_array('chat_query', $operations, true) ? 'total_latency_ms' : 'total_latency_ms';

        $latencies = RagTelemetryLog::query()
            ->whereIn('operation_type', $operations)
            ->pluck($column)
            ->map(fn ($value): float => (float) $value)
            ->sort()
            ->values()
            ->all();

        if ($latencies === []) {
            return ['avg_ms' => null, 'p95_ms' => null, 'count' => 0];
        }

        $count = count($latencies);
        $avg = array_sum($latencies) / $count;
        $p95 = $latencies[max(0, (int) ceil($count * 0.95) - 1)];

        return ['avg_ms' => round($avg, 1), 'p95_ms' => round($p95, 1), 'count' => $count];
    }

    /**
     * @return array<string, mixed>
     */
    private function qdrantStatus(): array
    {
        try {
            /** @var QdrantVectorService $qdrant */
            $qdrant = app(QdrantVectorService::class);

            return $qdrant->collectionInfo();
        } catch (Throwable $e) {
            return ['available' => false, 'error' => $e->getMessage()];
        }
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function contents(): array
    {
        $rows = [];

        foreach (ContentType::cases() as $type) {
            $class = $type->model();

            foreach ($class::query()->orderBy('title')->get() as $record) {
                $rows[] = $this->contentRow($type, $record);
            }
        }

        return $rows;
    }

    /**
     * @param  Model&IndexableContent  $record
     * @return array<string, mixed>
     */
    private function contentRow(ContentType $type, Model $record): array
    {
        $chunkCount = ContentVector::query()
            ->where('content_type', $type->value)
            ->where('content_id', $record->getKey())
            ->count();

        return [
            'id' => $record->getKey(),
            'type' => $type->value,
            'type_label' => $type->label(),
            'title' => $record->ragTitle(),
            'slug' => $record->getAttribute('slug'),
            'is_published' => (bool) $record->getAttribute('is_published'),
            'indexing_status' => $record->getAttribute('indexing_status')?->value,
            'last_indexed_at' => $record->getAttribute('last_indexed_at')?->toIso8601String(),
            'chunks' => $chunkCount,
        ];
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function telemetry(?string $operation): array
    {
        return RagTelemetryLog::query()
            ->when($operation !== null && $operation !== '', fn ($query) => $query->where('operation_type', $operation))
            ->latest('id')
            ->limit(25)
            ->get()
            ->map(fn (RagTelemetryLog $log): array => [
                'id' => $log->id,
                'operation' => $log->operation_type,
                'reference_id' => $log->reference_id,
                'chunk_size' => $log->chunk_size_config,
                'top_k' => $log->top_k_config,
                'preprocess_ms' => $log->preprocess_ms,
                'embedding_ms' => $log->embedding_ms,
                'vector_db_ms' => $log->vector_db_ms,
                'llm_ms' => $log->llm_generation_ms,
                'total_ms' => $log->total_latency_ms,
                'created_at' => $log->created_at?->toIso8601String(),
            ])
            ->all();
    }
}

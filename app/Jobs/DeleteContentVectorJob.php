<?php

namespace App\Jobs;

use App\Models\RagTelemetryLog;
use App\Services\Rag\QdrantVectorService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use RuntimeException;

class DeleteContentVectorJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    /** Moment the change was queued. Null for jobs queued before this existed. */
    public ?float $requestedAt = null;

    public function __construct(
        public string $contentType,
        public int $contentId,
    ) {
        $this->requestedAt = microtime(true);
    }

    public function handle(QdrantVectorService $qdrant): void
    {
        $startedAt = microtime(true);
        $queueWaitMs = $this->requestedAt !== null ? round(max(0, $startedAt - $this->requestedAt) * 1000, 2) : null;

        try {
            $deleted = $qdrant->deleteByReference($this->contentType, $this->contentId);
        } finally {
            RagTelemetryLog::create([
                'operation_type' => 'indexing_delete',
                'reference_id' => "{$this->contentType}:{$this->contentId}",
                'chunk_size_config' => (int) config('rag.chunk_size'),
                'top_k_config' => null,
                'queue_wait_ms' => $queueWaitMs,
                'preprocess_ms' => null,
                'embedding_ms' => null,
                'vector_db_ms' => round((microtime(true) - $startedAt) * 1000, 2),
                'llm_generation_ms' => null,
                'total_latency_ms' => round((microtime(true) - $startedAt) * 1000, 2),
                'retrieved_keys' => null,
            ]);
        }

        if (! $deleted) {
            throw new RuntimeException('Gagal menghapus vektor dari Qdrant.');
        }
    }
}

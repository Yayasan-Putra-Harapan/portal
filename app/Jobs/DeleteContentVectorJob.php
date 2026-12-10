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

    public function __construct(
        public string $contentType,
        public int $contentId,
    ) {}

    public function handle(QdrantVectorService $qdrant): void
    {
        $startedAt = microtime(true);

        try {
            $deleted = $qdrant->deleteByReference($this->contentType, $this->contentId);
        } finally {
            RagTelemetryLog::create([
                'operation_type' => 'indexing_delete',
                'reference_id' => "{$this->contentType}:{$this->contentId}",
                'chunk_size_config' => (int) config('rag.chunk_size'),
                'top_k_config' => null,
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

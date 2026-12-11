<?php

namespace App\Services\Rag;

use App\Models\RagTelemetryLog;

class RagOrchestratorService
{
    public const REFUSAL = 'Mohon maaf, informasi mengenai hal tersebut belum tersedia pada basis data resmi yayasan kami. Silakan menghubungi kontak administrasi yayasan untuk informasi lebih lanjut.';

    public function __construct(
        private EmbeddingService $embedder,
        private QdrantVectorService $qdrant,
    ) {}

    /**
     * Embed the question and fetch the Top-K closest published chunks.
     *
     * @return array{hits: array<int, array<string, mixed>>, embedding_ms: float, vector_db_ms: float}
     */
    public function retrieve(string $question): array
    {
        $step = microtime(true);
        $queryVector = $this->embedder->embed([$question])[0];
        $embeddingMs = $this->elapsedMs($step);

        $step = microtime(true);
        $hits = $this->qdrant->searchTopK($queryVector, (int) config('rag.top_k'), [
            ['key' => 'is_published', 'match' => ['value' => true]],
        ]);
        $vectorDbMs = $this->elapsedMs($step);

        return ['hits' => $hits, 'embedding_ms' => $embeddingMs, 'vector_db_ms' => $vectorDbMs];
    }

    /**
     * Keep only hits that clear the relevance gate.
     *
     * A hit-set is relevant when its best hit clears `rag.min_score`. The
     * optional margin (`rag.min_margin`, default 0) additionally requires the
     * best hit to stand out from the average of the retrieved set.
     *
     * @param  array<int, array<string, mixed>>  $hits
     * @return array<int, array<string, mixed>>
     */
    public function relevantHits(array $hits): array
    {
        if ($hits === []) {
            return [];
        }

        $scores = array_map(fn (array $hit): float => (float) ($hit['score'] ?? 0), $hits);
        $best = max($scores);
        $average = array_sum($scores) / count($scores);
        $margin = (float) config('rag.min_margin');

        if ($best < (float) config('rag.min_score') || ($best - $average) < $margin) {
            return [];
        }

        $threshold = (float) config('rag.similarity_threshold');

        return array_values(array_filter(
            $hits,
            fn (array $hit): bool => (float) ($hit['score'] ?? 0) >= $threshold,
        ));
    }

    /**
     * Answer a visitor question from the indexed knowledge base.
     *
     * @return array{answer: string, sources: array<int, string>, contexts: array<int, string>, refused: bool}
     */
    public function ask(string $question): array
    {
        $startedAt = microtime(true);
        $llmGenerationMs = null;

        $retrieval = $this->retrieve($question);
        $hits = $this->relevantHits($retrieval['hits']);

        $sources = $this->sourcesFromHits($hits);
        $contexts = array_values(array_filter(array_map(
            fn (array $hit): string => (string) ($hit['payload']['chunk_text'] ?? ''),
            $hits,
        )));
        $refused = $hits === [];

        if ($refused) {
            $answer = self::REFUSAL;
        } else {
            $step = microtime(true);
            $answer = trim((new YayasanAssistantAgent(implode("\n\n---\n\n", $contexts)))->prompt($question)->text);
            $llmGenerationMs = $this->elapsedMs($step);
        }

        RagTelemetryLog::create([
            'operation_type' => 'chat_query',
            'reference_id' => null,
            'chunk_size_config' => (int) config('rag.chunk_size'),
            'top_k_config' => (int) config('rag.top_k'),
            'preprocess_ms' => null,
            'embedding_ms' => $retrieval['embedding_ms'],
            'vector_db_ms' => $retrieval['vector_db_ms'],
            'llm_generation_ms' => $llmGenerationMs,
            'total_latency_ms' => $this->elapsedMs($startedAt),
            'retrieved_keys' => $sources,
        ]);

        return ['answer' => $answer, 'sources' => $sources, 'contexts' => $contexts, 'refused' => $refused];
    }

    /**
     * @param  array<int, array<string, mixed>>  $hits
     * @return array<int, string>
     */
    public function sourcesFromHits(array $hits): array
    {
        return array_values(array_filter(array_map(
            fn (array $hit): ?string => $hit['payload']['deterministic_key'] ?? null,
            $hits,
        )));
    }

    private function elapsedMs(float $startedAt): float
    {
        return round((microtime(true) - $startedAt) * 1000, 2);
    }
}

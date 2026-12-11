<?php

namespace App\Services\Rag;

use Laravel\Ai\Embeddings;
use Laravel\Ai\Exceptions\RateLimitedException;

class EmbeddingService
{
    /**
     * Generate embedding vectors for the given texts.
     *
     * Retries with a growing backoff when the provider rate-limits the request,
     * which makes long evaluation runs (chunking matrix, RAGAS export) resilient
     * without changing the ingestion behaviour of a single admin save.
     *
     * @param  array<int, string>  $texts
     * @return array<int, array<float>>
     */
    public function embed(array $texts): array
    {
        return retry(
            [1000, 3000, 6000, 12000, 20000],
            fn (): array => Embeddings::for($texts)
                ->dimensions((int) config('rag.qdrant.dimension'))
                ->generate()
                ->embeddings,
            1000,
            fn (\Throwable $e): bool => $e instanceof RateLimitedException,
        );
    }
}

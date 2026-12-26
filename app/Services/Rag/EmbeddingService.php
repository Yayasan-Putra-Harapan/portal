<?php

namespace App\Services\Rag;

use Laravel\Ai\Embeddings;
use Laravel\Ai\Exceptions\FailoverableException;
use Laravel\Ai\Exceptions\RateLimitedException;
use Laravel\Ai\Providers\Provider;
use Throwable;

class EmbeddingService
{
    /**
     * Embed a visitor question. Fails fast because someone is waiting for it,
     * unlike embed() whose long backoff suits background indexing.
     *
     * @param  array<int, string>  $questions
     * @return array<int, array<float>>
     */
    public function embedQuestions(array $questions): array
    {
        return retry(
            [300],
            fn (): array => $this->generate($questions, 'RETRIEVAL_QUERY', 8, (bool) config('rag.question_embedding_cache', true)),
            when: fn (Throwable $e): bool => $e instanceof FailoverableException,
        );
    }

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
            fn (): array => $this->generate($texts, 'RETRIEVAL_DOCUMENT', 30),
            1000,
            fn (Throwable $e): bool => $e instanceof RateLimitedException,
        );
    }

    /**
     * Questions and documents use their own Gemini task type so short questions
     * land closer to the passage answering them.
     *
     * @param  array<int, string>  $texts
     * @return array<int, array<float>>
     */
    private function generate(array $texts, string $taskType, int $timeoutSeconds, bool $cache = true): array
    {
        return Embeddings::for($texts)
            ->dimensions((int) config('rag.qdrant.dimension'))
            ->withProviderOptions(fn (Provider $provider): array => $provider->driver() === 'gemini'
                ? ['taskType' => $taskType]
                : [])
            ->timeout($timeoutSeconds)
            ->cache($cache ? null : 0)
            ->generate()
            ->embeddings;
    }
}

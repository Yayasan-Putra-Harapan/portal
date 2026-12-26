<?php

namespace App\Services\Rag;

use Illuminate\Support\Sleep;

/**
 * Watches retrieval until a content change becomes visible to the chatbot.
 */
class FreshnessProbe
{
    public function __construct(private RagOrchestratorService $rag) {}

    /**
     * Whether the text is in the Top-K chunks for the question. The question
     * vector is cached, so repeated checks add only the vector search time.
     */
    public function isRetrievable(string $question, string $text): bool
    {
        return collect($this->rag->retrieve($question, includeListing: false)['hits'])->contains(
            fn (array $hit): bool => RagEvaluator::containsPassage((string) ($hit['payload']['chunk_text'] ?? ''), $text),
        );
    }

    /**
     * Milliseconds from $startedAt until the text appears (or disappears), or
     * null when the timeout passes first.
     */
    public function waitUntil(string $question, string $text, bool $present, float $startedAt, int $timeoutSeconds, int $intervalMs = 100): ?float
    {
        do {
            if ($this->isRetrievable($question, $text) === $present) {
                return round((microtime(true) - $startedAt) * 1000, 2);
            }

            Sleep::for($intervalMs)->milliseconds();
        } while (microtime(true) - $startedAt < $timeoutSeconds);

        return null;
    }
}

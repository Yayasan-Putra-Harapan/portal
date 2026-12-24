<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

/**
 * Persists the outcome of the scheduled Humas mirror synchronisation so the
 * admin dashboard and Humas content listings can surface stale syncs and
 * failures without digging through container logs.
 */
class HumasSyncStatus
{
    private const CACHE_KEY = 'humas:sync_status';

    /**
     * @return array{
     *     last_success_at: string|null,
     *     last_attempt_at: string|null,
     *     last_error: string|null,
     *     counts: array{news:int, announcements:int, agenda:int, removed:int},
     *     skipped_prune: list<string>
     * }
     */
    public function current(): array
    {
        $stored = Cache::get(self::CACHE_KEY);
        $stored = is_array($stored) ? $stored : [];
        $defaults = $this->defaults();
        $counts = is_array($stored['counts'] ?? null) ? $stored['counts'] : [];

        return [
            ...$defaults,
            ...$stored,
            'counts' => [
                ...$defaults['counts'],
                ...array_intersect_key($counts, $defaults['counts']),
            ],
            'skipped_prune' => is_array($stored['skipped_prune'] ?? null)
                ? array_values(array_filter($stored['skipped_prune'], 'is_string'))
                : [],
        ];
    }

    /**
     * @param  array{news:int, announcements:int, agenda:int, removed:int}  $counts
     * @param  list<string>  $skippedPrune
     */
    public function recordSuccess(array $counts, array $skippedPrune = []): void
    {
        $now = now()->toIso8601String();

        Cache::forever(self::CACHE_KEY, [
            'last_success_at' => $now,
            'last_attempt_at' => $now,
            'last_error' => null,
            'counts' => $counts,
            'skipped_prune' => $skippedPrune,
        ]);
    }

    public function recordFailure(string $error): void
    {
        $current = $this->current();

        Cache::forever(self::CACHE_KEY, [
            ...$current,
            'last_attempt_at' => now()->toIso8601String(),
            'last_error' => Str::limit($error, 300),
        ]);
    }

    /**
     * @return array{
     *     last_success_at: null,
     *     last_attempt_at: null,
     *     last_error: null,
     *     counts: array{news:0, announcements:0, agenda:0, removed:0},
     *     skipped_prune: list<string>
     * }
     */
    private function defaults(): array
    {
        return [
            'last_success_at' => null,
            'last_attempt_at' => null,
            'last_error' => null,
            'counts' => [
                'news' => 0,
                'announcements' => 0,
                'agenda' => 0,
                'removed' => 0,
            ],
            'skipped_prune' => [],
        ];
    }
}

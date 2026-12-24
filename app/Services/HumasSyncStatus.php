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
        $counts = is_array($stored['counts'] ?? null) ? $stored['counts'] : [];
        $text = fn (string $key): ?string => is_string($stored[$key] ?? null) ? $stored[$key] : null;

        return [
            'last_success_at' => $text('last_success_at'),
            'last_attempt_at' => $text('last_attempt_at'),
            'last_error' => $text('last_error'),
            'counts' => [
                'news' => (int) ($counts['news'] ?? 0),
                'announcements' => (int) ($counts['announcements'] ?? 0),
                'agenda' => (int) ($counts['agenda'] ?? 0),
                'removed' => (int) ($counts['removed'] ?? 0),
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
}

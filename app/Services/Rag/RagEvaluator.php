<?php

namespace App\Services\Rag;

use App\ContentType;
use App\Jobs\SyncContentVectorJob;
use App\Models\Concerns\IndexableContent;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

/**
 * Shared evaluation helpers used by the RAG artisan commands: re-indexing the
 * whole knowledge base for a given chunk configuration and scoring Hit Rate@K
 * against the in-scope evaluation dataset.
 */
class RagEvaluator
{
    public function __construct(private RagOrchestratorService $rag) {}

    /**
     * Load the in-scope questions from the evaluation dataset.
     *
     * @return Collection<int, array<string, mixed>>
     */
    public function inScopeQuestions(string $datasetPath): Collection
    {
        $dataset = json_decode((string) file_get_contents($datasetPath), true);
        $questions = is_array($dataset['questions'] ?? null) ? $dataset['questions'] : [];

        return collect($questions)->where('type', 'in-scope')->values();
    }

    /**
     * Re-index every indexable record synchronously with the given chunking.
     *
     * @param  callable(int, int):void|null  $onEach  Called after each record (done, total).
     */
    public function reindexAll(int $chunkSize, int $overlap, ?callable $onEach = null): void
    {
        config([
            'rag.chunk_size' => $chunkSize,
            'rag.chunk_overlap' => $overlap,
        ]);

        $contents = $this->allContents();
        $total = $contents->count();
        $done = 0;

        foreach ($contents as $content) {
            retry(3, fn () => SyncContentVectorJob::dispatchSync($content->getMorphClass(), $content->getKey()), 2000);
            $done++;

            if ($onEach !== null) {
                $onEach($done, $total);
            }
        }
    }

    /**
     * Slug => deterministic-key prefix map (e.g. "program-paud" => "program_1_").
     *
     * @return Collection<string, string>
     */
    public function keyPrefixes(): Collection
    {
        return $this->allContents()->mapWithKeys(
            fn (IndexableContent&Model $content): array => [
                (string) $content->getAttribute('slug') => $this->keyPrefix($content),
            ],
        );
    }

    private function keyPrefix(IndexableContent&Model $content): string
    {
        return "{$content->ragCategory()}_{$content->getKey()}_";
    }

    /**
     * Score Hit Rate@K for the given questions.
     *
     * @param  Collection<int, array<string, mixed>>  $questions
     * @param  Collection<string, string>  $prefixes
     * @return array{hit_rate: float, hits: int, total: int, avg_retrieval_ms: float, rows: array<int, array<string, mixed>>}
     */
    public function hitRate(Collection $questions, Collection $prefixes, int $delayMicros = 0): array
    {
        $rows = [];
        $latencies = [];

        foreach ($questions as $index => $question) {
            $retrieval = retry(3, fn (): array => $this->rag->retrieve((string) $question['question']), 2000);
            $keys = $this->rag->sourcesFromHits($retrieval['hits']);
            $prefix = $prefixes->get((string) $question['expected_content']);

            $hit = $prefix !== null && collect($keys)->contains(
                fn (string $key): bool => Str::startsWith($key, $prefix),
            );

            $latencies[] = $retrieval['embedding_ms'] + $retrieval['vector_db_ms'];

            $rows[] = [
                'id' => $question['id'],
                'expected_content' => $question['expected_content'],
                'retrieved' => implode(', ', $keys),
                'hit' => $hit ? 'YA' : 'TIDAK',
            ];

            if ($delayMicros > 0 && $index < $questions->count() - 1) {
                usleep($delayMicros);
            }
        }

        $hits = count(array_filter($rows, fn (array $row): bool => $row['hit'] === 'YA'));
        $total = count($rows);

        return [
            'hit_rate' => $total > 0 ? round($hits / $total * 100, 2) : 0.0,
            'hits' => $hits,
            'total' => $total,
            'avg_retrieval_ms' => round(array_sum($latencies) / max(1, count($latencies)), 2),
            'rows' => $rows,
        ];
    }

    /**
     * @param  array<int, float>  $values
     * @return array{avg: float, median: float, p95: float}
     */
    public function latencyStats(array $values): array
    {
        if ($values === []) {
            return ['avg' => 0.0, 'median' => 0.0, 'p95' => 0.0];
        }

        sort($values);
        $count = count($values);
        $median = $count % 2 === 0
            ? ($values[$count / 2 - 1] + $values[$count / 2]) / 2
            : $values[intdiv($count, 2)];
        $p95 = $values[max(0, (int) ceil($count * 0.95) - 1)];

        return [
            'avg' => round(array_sum($values) / $count, 2),
            'median' => round($median, 2),
            'p95' => round($p95, 2),
        ];
    }

    /**
     * @return Collection<int, IndexableContent&Model>
     */
    public function allContents(): Collection
    {
        /** @var Collection<int, IndexableContent&Model> $contents */
        $contents = collect();

        foreach (ContentType::cases() as $type) {
            $class = $type->model();
            $contents = $contents->merge($class::query()->get());
        }

        return $contents;
    }
}

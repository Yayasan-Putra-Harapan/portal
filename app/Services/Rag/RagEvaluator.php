<?php

namespace App\Services\Rag;

use App\ContentType;
use App\Jobs\SyncContentVectorJob;
use App\Jobs\SyncSiteKnowledgeJob;
use App\Models\Concerns\IndexableContent;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\File;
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
        return $this->questions($datasetPath, 'in-scope');
    }

    /**
     * Load the questions the knowledge base has no answer for.
     *
     * @return Collection<int, array<string, mixed>>
     */
    public function outOfScopeQuestions(string $datasetPath): Collection
    {
        return $this->questions($datasetPath, 'out-of-scope');
    }

    /**
     * @return Collection<int, array<string, mixed>>
     */
    private function questions(string $datasetPath, string $type): Collection
    {
        $dataset = json_decode((string) file_get_contents($datasetPath), true);
        $questions = is_array($dataset['questions'] ?? null) ? $dataset['questions'] : [];

        return collect($questions)->where('type', $type)->values();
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

        retry(3, fn () => SyncSiteKnowledgeJob::dispatchSync(), 2000);
    }

    /**
     * Whether a passage appears in the text, ignoring case and whitespace.
     */
    public static function containsPassage(string $text, string $passage): bool
    {
        $normalize = fn (string $value): string => Str::of($value)->lower()->squish()->toString();

        return $passage !== '' && str_contains($normalize($text), $normalize($passage));
    }

    /**
     * Score Hit Rate@K: a question is a hit when every passage it needs is in
     * the Top-K chunks. Matching on passages instead of documents keeps the
     * score sensitive to chunk size when a document has several chunks.
     *
     * @param  Collection<int, array<string, mixed>>  $questions
     * @return array{hit_rate: float, hits: int, total: int, avg_retrieval_ms: float, rows: array<int, array<string, mixed>>}
     */
    public function hitRate(Collection $questions, int $delayMicros = 0): array
    {
        $rows = [];
        $latencies = [];
        $cacheQuestions = config('rag.question_embedding_cache');
        config(['rag.question_embedding_cache' => false]);

        try {
            foreach ($questions as $index => $question) {
                $retrieval = retry(3, fn (): array => $this->rag->retrieve((string) $question['question'], includeListing: false), 2000);
                $chunks = array_map(fn (array $hit): string => (string) ($hit['payload']['chunk_text'] ?? ''), $retrieval['hits']);
                $passages = array_column($question['evidence'], 'text');
                $found = count(array_filter($passages, fn (string $passage): bool => collect($chunks)->contains(
                    fn (string $chunk): bool => self::containsPassage($chunk, $passage),
                )));

                $latencies[] = $retrieval['embedding_ms'] + $retrieval['vector_db_ms'];

                $rows[] = [
                    'id' => $question['id'],
                    'expected_content' => implode(', ', array_unique(array_column($question['evidence'], 'content'))),
                    'retrieved' => implode(', ', $this->rag->sourcesFromHits($retrieval['hits'])),
                    'evidence_found' => "{$found}/".count($passages),
                    'hit' => $passages !== [] && $found === count($passages) ? 'YA' : 'TIDAK',
                ];

                if ($delayMicros > 0 && $index < $questions->count() - 1) {
                    usleep($delayMicros);
                }
            }
        } finally {
            config(['rag.question_embedding_cache' => $cacheQuestions]);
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
     * Ask the chatbot every question without the answer cache,
     * question vector cache, or fallback provider, so each answer is timed in
     * full and comes from the same model and the current index. Rate limits are waited out instead of switching models.
     *
     * @param  Collection<int, array<string, mixed>>  $questions
     * @param  callable(): void|null  $onEach
     * @return array<int, array{id: string, category: string, question: string, answer: string, contexts: array<int, string>, ground_truth: string|null, refused: bool}>
     */
    public function answers(Collection $questions, int $delayMicros = 0, ?callable $onEach = null): array
    {
        $rows = [];
        $cacheTtl = config('rag.answer_cache_ttl');
        $providers = config('rag.llm_providers');
        $cacheQuestions = config('rag.question_embedding_cache');
        config([
            'rag.answer_cache_ttl' => 0,
            'rag.question_embedding_cache' => false,
            'rag.llm_providers' => array_slice($providers, 0, 1),
        ]);

        try {
            foreach ($questions as $index => $question) {
                $result = retry([3000, 20000, 60000], fn (): array => $this->rag->ask((string) $question['question']));

                $rows[] = [
                    'id' => (string) $question['id'],
                    'category' => (string) ($question['category'] ?? ''),
                    'question' => (string) $question['question'],
                    'answer' => $result['answer'],
                    'contexts' => $result['contexts'],
                    'ground_truth' => $question['ground_truth'] ?? null,
                    'refused' => $result['refused'],
                ];

                if ($onEach !== null) {
                    $onEach();
                }

                if ($delayMicros > 0 && $index < $questions->count() - 1) {
                    usleep($delayMicros);
                }
            }
        } finally {
            config([
                'rag.answer_cache_ttl' => $cacheTtl,
                'rag.question_embedding_cache' => $cacheQuestions,
                'rag.llm_providers' => $providers,
            ]);
        }

        return $rows;
    }

    /**
     * Save the RAGAS input for one configuration and measure its refusal rates.
     *
     * @return array{refusal_rate: float, wrong_refusal_rate: float, answers_file: string}
     */
    public function exportAnswers(string $datasetPath, string $directory, int $chunkSize, int $topK, int $delayMicros = 0): array
    {
        $answers = $this->answers($this->inScopeQuestions($datasetPath), $delayMicros);
        $outOfScope = $this->answers($this->outOfScopeQuestions($datasetPath), $delayMicros);
        $name = "chunk{$chunkSize}_topk{$topK}.json";
        $flags = JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR;

        File::ensureDirectoryExists($directory);
        File::put("{$directory}/jawaban_{$name}", json_encode($answers, $flags));
        File::put("{$directory}/penolakan_{$name}", json_encode($outOfScope, $flags));

        return [
            'refusal_rate' => $this->refusalRate($outOfScope),
            'wrong_refusal_rate' => $this->refusalRate($answers),
            'answers_file' => "jawaban_{$name}",
        ];
    }

    /**
     * Share of answers that refused, in percent.
     *
     * @param  array<int, array{refused: bool}>  $answers
     */
    public function refusalRate(array $answers): float
    {
        $refused = count(array_filter($answers, fn (array $answer): bool => $answer['refused']));

        return $answers === [] ? 0.0 : round($refused / count($answers) * 100, 2);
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

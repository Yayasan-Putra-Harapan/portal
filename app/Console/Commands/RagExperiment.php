<?php

namespace App\Console\Commands;

use App\Services\Rag\RagEvaluator;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\File;

#[Signature('rag:experiment
    {--delay=0 : Jeda antar pertanyaan dalam detik}
    {--topk-only : Hanya bandingkan Top-K 3 vs 5 pada konfigurasi chunk yang sedang aktif (tanpa re-index)}
    {--with-answers : Ajukan 30 pertanyaan ke chatbot pada setiap konfigurasi untuk RAGAS dan tingkat penolakan}')]
#[Description('Matriks eksperimen chunk (300/500/800) dan Top-K (3/5) untuk Hit Rate@K — artefak Bab 4')]
class RagExperiment extends Command
{
    private const DATASET = 'tests/rag_evaluation/evaluation_questions.json';

    private const OUTPUT_DIR = 'app/rag_evaluation';

    /** @var array<int, array{chunk: int, overlap: int}> */
    private const CHUNK_PHASE = [
        ['chunk' => 300, 'overlap' => 30],
        ['chunk' => 500, 'overlap' => 50],
        ['chunk' => 800, 'overlap' => 80],
    ];

    public function handle(RagEvaluator $evaluator): int
    {
        $datasetPath = base_path(self::DATASET);

        if (! File::exists($datasetPath)) {
            $this->error("Dataset tidak ditemukan: {$datasetPath}");

            return self::FAILURE;
        }

        $questions = $evaluator->inScopeQuestions($datasetPath);
        $delayMicros = (int) round(((float) $this->option('delay')) * 1_000_000);
        $results = [];

        if ($this->option('topk-only')) {
            $chunk = (int) config('rag.chunk_size');
            $overlap = (int) config('rag.chunk_overlap');

            $this->info("Mode --topk-only: bandingkan Top-K pada chunk {$chunk}/overlap {$overlap} (vektor yang ada).");

            foreach ([3, 5] as $topK) {
                $this->line("  Top-K {$topK}");
                $results[] = $this->runConfig($evaluator, $questions, $chunk, $overlap, $topK, $delayMicros, true);
            }

            $bestChunk = $chunk;
            $bestOverlap = $overlap;
        } else {
            $this->info('Tahap 1 — variasi ukuran chunk (Top-K tetap '.config('rag.top_k').').');

            // Tahap 1: compare chunk sizes at the current Top-K.
            foreach (self::CHUNK_PHASE as $config) {
                $this->line("  Chunk {$config['chunk']} / overlap {$config['overlap']}");
                $results[] = $this->runConfig($evaluator, $questions, $config['chunk'], $config['overlap'], (int) config('rag.top_k'), $delayMicros, false);
            }

            // Tahap 2: best chunk size, compare Top-K 3 vs 5.
            $best = collect($results)->sortByDesc('hit_rate')->first();
            $bestChunk = (int) $best['chunk'];
            $bestOverlap = (int) $best['overlap'];

            $this->info("Tahap 2 — variasi Top-K (chunk terbaik: {$bestChunk}).");

            // Re-index once at the best chunk size so both Top-K runs share the
            // same vectors (Tahap 1 left the collection on the last-tested size).
            $evaluator->reindexAll($bestChunk, $bestOverlap);

            foreach ([3, 5] as $topK) {
                $this->line("  Top-K {$topK}");
                $results[] = $this->runConfig($evaluator, $questions, $bestChunk, $bestOverlap, $topK, $delayMicros, true);
            }
        }

        $this->renderSummary($results);
        $this->writeArtifacts($results, $bestChunk, $bestOverlap);

        return self::SUCCESS;
    }

    /**
     * @param  Collection<int, array<string, mixed>>  $questions
     * @return array<string, mixed>
     */
    private function runConfig(
        RagEvaluator $evaluator,
        Collection $questions,
        int $chunkSize,
        int $overlap,
        int $topK,
        int $delayMicros,
        bool $skipIndex,
    ): array {
        if (! $skipIndex) {
            $evaluator->reindexAll($chunkSize, $overlap);
        }

        config(['rag.top_k' => $topK]);
        $metrics = $evaluator->hitRate($questions, $delayMicros);

        $result = [
            'chunk' => $chunkSize,
            'overlap' => $overlap,
            'top_k' => $topK,
            'hit_rate' => $metrics['hit_rate'],
            'hits' => $metrics['hits'],
            'total' => $metrics['total'],
            'avg_retrieval_ms' => $metrics['avg_retrieval_ms'],
            'rows' => $metrics['rows'],
        ];

        if ($this->option('with-answers')) {
            $result = [...$result, ...$evaluator->exportAnswers(base_path(self::DATASET), storage_path(self::OUTPUT_DIR), $chunkSize, $topK, $delayMicros)];
            $this->info("  → Penolakan out-of-scope: {$result['refusal_rate']}% · penolakan keliru in-scope: {$result['wrong_refusal_rate']}%");
        }

        $this->info("  → Hit Rate@{$topK}: {$metrics['hits']}/{$metrics['total']} ({$metrics['hit_rate']}%) · {$metrics['avg_retrieval_ms']} ms");

        return $result;
    }

    /**
     * @param  array<int, array<string, mixed>>  $results
     */
    private function renderSummary(array $results): void
    {
        $this->newLine();
        $this->table(
            ['Chunk', 'Overlap', 'Top-K', 'Hit Rate', 'Hit/Total', 'Latensi (ms)'],
            array_map(fn (array $r): array => [
                $r['chunk'],
                $r['overlap'],
                $r['top_k'],
                $r['hit_rate'].'%',
                "{$r['hits']}/{$r['total']}",
                $r['avg_retrieval_ms'],
            ], $results),
        );
    }

    /**
     * @param  array<int, array<string, mixed>>  $results
     */
    private function writeArtifacts(array $results, int $bestChunk, int $bestOverlap): void
    {
        $dir = storage_path(self::OUTPUT_DIR);
        File::ensureDirectoryExists($dir);

        $runAt = now()->toIso8601String();

        File::put("{$dir}/eksperimen_chunk_topk.json", json_encode([
            'run_at' => $runAt,
            'best_chunk' => $bestChunk,
            'best_overlap' => $bestOverlap,
            'results' => $results,
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR));

        $csv = "chunk_size,overlap,top_k,hit_rate,hits,total,avg_retrieval_ms,refusal_rate,wrong_refusal_rate\n";

        foreach ($results as $r) {
            $csv .= "{$r['chunk']},{$r['overlap']},{$r['top_k']},{$r['hit_rate']},{$r['hits']},{$r['total']},{$r['avg_retrieval_ms']},".($r['refusal_rate'] ?? '').','.($r['wrong_refusal_rate'] ?? '')."\n";
        }

        File::put("{$dir}/eksperimen_chunk_topk.csv", $csv);

        $this->info("Artefak tersimpan: {$dir}/eksperimen_chunk_topk.{{json,csv}}");
    }
}

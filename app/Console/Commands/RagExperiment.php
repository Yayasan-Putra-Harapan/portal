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
    {--topk-only : Hanya bandingkan Top-K 3 vs 5 pada konfigurasi chunk yang sedang aktif (tanpa re-index)}')]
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
        $prefixes = $evaluator->keyPrefixes();
        $delayMicros = (int) round(((float) $this->option('delay')) * 1_000_000);
        $results = [];

        if ($this->option('topk-only')) {
            $chunk = (int) config('rag.chunk_size');
            $overlap = (int) config('rag.chunk_overlap');

            $this->info("Mode --topk-only: bandingkan Top-K pada chunk {$chunk}/overlap {$overlap} (vektor yang ada).");

            foreach ([3, 5] as $topK) {
                $this->line("  Top-K {$topK}");
                $results[] = $this->runConfig($evaluator, $questions, $prefixes, $chunk, $overlap, $topK, $delayMicros, true);
            }

            $bestChunk = $chunk;
            $bestOverlap = $overlap;
        } else {
            $this->info('Tahap 1 — variasi ukuran chunk (Top-K tetap '.config('rag.top_k').').');

            // Tahap 1: compare chunk sizes at the current Top-K.
            foreach (self::CHUNK_PHASE as $config) {
                $this->line("  Chunk {$config['chunk']} / overlap {$config['overlap']}");
                $results[] = $this->runConfig($evaluator, $questions, $prefixes, $config['chunk'], $config['overlap'], (int) config('rag.top_k'), $delayMicros, false);
            }

            // Tahap 2: best chunk size, compare Top-K 3 vs 5.
            $best = collect($results)->sortByDesc('hit_rate')->first();
            $bestChunk = (int) $best['chunk'];
            $bestOverlap = (int) $best['overlap'];

            $this->info("Tahap 2 — variasi Top-K (chunk terbaik: {$bestChunk}).");

            foreach ([3, 5] as $topK) {
                $this->line("  Top-K {$topK}");
                $results[] = $this->runConfig($evaluator, $questions, $prefixes, $bestChunk, $bestOverlap, $topK, $delayMicros, $bestChunk === (int) $best['chunk'] && $this->alreadyIndexed($results, $bestChunk, $topK));
            }
        }

        $this->renderSummary($results);
        $this->writeArtifacts($results, $bestChunk, $bestOverlap);

        return self::SUCCESS;
    }

    /**
     * Tahap 2 re-uses the vectors already built for the best chunk size when the
     * Top-K matches a configuration that Tahap 1 already indexed.
     *
     * @param  array<int, array<string, mixed>>  $results
     */
    private function alreadyIndexed(array $results, int $chunk, int $topK): bool
    {
        foreach ($results as $result) {
            if ($result['chunk'] === $chunk && $result['top_k'] === $topK) {
                return true;
            }
        }

        return false;
    }

    /**
     * @param  Collection<int, array<string, mixed>>  $questions
     * @param  Collection<string, string>  $prefixes
     * @return array<string, mixed>
     */
    private function runConfig(
        RagEvaluator $evaluator,
        $questions,
        $prefixes,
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
        $metrics = $evaluator->hitRate($questions, $prefixes, $delayMicros);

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
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));

        $csv = "chunk_size,overlap,top_k,hit_rate,hits,total,avg_retrieval_ms\n";

        foreach ($results as $r) {
            $csv .= "{$r['chunk']},{$r['overlap']},{$r['top_k']},{$r['hit_rate']},{$r['hits']},{$r['total']},{$r['avg_retrieval_ms']}\n";
        }

        File::put("{$dir}/eksperimen_chunk_topk.csv", $csv);

        $this->info("Artefak tersimpan: {$dir}/eksperimen_chunk_topk.{{json,csv}}");
    }
}

<?php

namespace App\Console\Commands;

use App\Services\Rag\RagEvaluator;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;

#[Signature('rag:evaluate
    {--chunk-size=500 : Target ukuran chunk (token)}
    {--overlap=50 : Overlap antar chunk (token)}
    {--top-k=3 : Jumlah chunk yang diambil}
    {--limit=0 : Batasi jumlah pertanyaan (0 = semua)}
    {--delay=1 : Jeda antar pertanyaan dalam detik}
    {--skip-index : Jangan re-index konten (mis. hanya mengubah Top-K)}
    {--with-answers : Ajukan juga 30 pertanyaan ke chatbot untuk RAGAS dan tingkat penolakan}')]
#[Description('Re-index konten lalu hitung Hit Rate@K untuk 24 pertanyaan in-scope')]
class RagEvaluate extends Command
{
    private const DATASET = 'tests/rag_evaluation/evaluation_questions.json';

    private const OUTPUT_DIR = 'app/rag_evaluation';

    public function handle(RagEvaluator $evaluator): int
    {
        $chunkSize = (int) $this->option('chunk-size');
        $overlap = (int) $this->option('overlap');
        $topK = (int) $this->option('top-k');
        $limit = (int) $this->option('limit');
        $delayMicros = (int) round(((float) $this->option('delay')) * 1_000_000);

        $datasetPath = base_path(self::DATASET);

        if (! File::exists($datasetPath)) {
            $this->error("Dataset tidak ditemukan: {$datasetPath}");

            return self::FAILURE;
        }

        $questions = $evaluator->inScopeQuestions($datasetPath);

        if ($limit > 0) {
            $questions = $questions->take($limit);
        }

        config([
            'rag.chunk_size' => $chunkSize,
            'rag.chunk_overlap' => $overlap,
            'rag.top_k' => $topK,
        ]);

        $contentCount = $evaluator->allContents()->count();

        $this->info("Re-indexing {$contentCount} konten (chunk={$chunkSize}, overlap={$overlap}, top_k={$topK})...");

        if ($this->option('skip-index')) {
            $this->warn('Re-index dilewati (--skip-index); memakai vektor yang sudah ada.');
        } else {
            $bar = $this->output->createProgressBar($contentCount);

            $evaluator->reindexAll($chunkSize, $overlap, function () use ($bar): void {
                $bar->advance();
            });

            $bar->finish();
        }

        $this->newLine(2);

        $metrics = $evaluator->hitRate($questions, $delayMicros);

        $this->table(
            ['Pertanyaan', 'Konten Target', 'Top-K Terambil', 'Bukti', 'Hit'],
            array_map(fn (array $row): array => [
                $row['id'],
                $row['expected_content'],
                $row['retrieved'],
                $row['evidence_found'],
                $row['hit'],
            ], $metrics['rows']),
        );

        $this->info("Hit Rate@{$topK}: {$metrics['hits']}/{$metrics['total']} ({$metrics['hit_rate']}%)");
        $this->line("Rata-rata latensi retrieval: {$metrics['avg_retrieval_ms']} ms");

        if ($limit > 0) {
            $this->warn('Mode uji cepat (--limit>0): hasil tidak disimpan sebagai artefak Bab 4.');

            return self::SUCCESS;
        }

        $answers = [];

        if ($this->option('with-answers')) {
            $answers = $evaluator->exportAnswers($datasetPath, storage_path(self::OUTPUT_DIR), $chunkSize, $topK, $delayMicros);
            $this->info("Penolakan out-of-scope: {$answers['refusal_rate']}% · penolakan keliru in-scope: {$answers['wrong_refusal_rate']}%");
        }

        $outputPath = storage_path(self::OUTPUT_DIR."/chunk{$chunkSize}_overlap{$overlap}_topk{$topK}.json");
        File::ensureDirectoryExists(dirname($outputPath));
        File::put($outputPath, json_encode([
            'config' => ['chunk_size' => $chunkSize, 'chunk_overlap' => $overlap, 'top_k' => $topK],
            'run_at' => now()->toIso8601String(),
            'hit_rate' => $metrics['hit_rate'],
            'hits' => $metrics['hits'],
            'total' => $metrics['total'],
            'avg_retrieval_ms' => $metrics['avg_retrieval_ms'],
            'rows' => $metrics['rows'],
            ...$answers,
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR));

        $this->info("Hasil disimpan: {$outputPath}");

        return self::SUCCESS;
    }
}

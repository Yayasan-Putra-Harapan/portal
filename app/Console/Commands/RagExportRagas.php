<?php

namespace App\Console\Commands;

use App\Services\Rag\RagEvaluator;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;

#[Signature('rag:export-ragas
    {--limit=0 : Batasi jumlah pertanyaan (0 = semua)}
    {--delay=2 : Jeda antar pertanyaan dalam detik}')]
#[Description('Jalankan 24 pertanyaan in-scope dan ekspor question/answer/contexts/ground_truth untuk RAGAS')]
class RagExportRagas extends Command
{
    private const DATASET = 'tests/rag_evaluation/evaluation_questions.json';

    private const OUTPUT = 'app/rag_evaluation/hasil_uji_chatbot_24_inscope.json';

    public function handle(RagEvaluator $evaluator): int
    {
        $datasetPath = base_path(self::DATASET);

        if (! File::exists($datasetPath)) {
            $this->error("Dataset tidak ditemukan: {$datasetPath}");

            return self::FAILURE;
        }

        $limit = (int) $this->option('limit');
        $delayMicros = (int) round(((float) $this->option('delay')) * 1_000_000);

        $questions = $evaluator->inScopeQuestions($datasetPath);

        if ($limit > 0) {
            $questions = $questions->take($limit);
        }

        $bar = $this->output->createProgressBar($questions->count());
        $rows = $evaluator->answers($questions, $delayMicros, fn () => $bar->advance());

        $bar->finish();
        $this->newLine(2);

        $outputPath = storage_path(self::OUTPUT);
        File::ensureDirectoryExists(dirname($outputPath));
        File::put($outputPath, json_encode($rows, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR));

        $this->info(count($rows)." hasil disimpan: {$outputPath}");
        $this->line('Jalankan skrip RAGAS: python tests/rag_evaluation/ragas_evaluation.py');

        return self::SUCCESS;
    }
}

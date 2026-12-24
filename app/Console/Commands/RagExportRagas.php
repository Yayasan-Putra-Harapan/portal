<?php

namespace App\Console\Commands;

use App\Services\Rag\RagOrchestratorService;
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

    public function handle(RagOrchestratorService $rag): int
    {
        $datasetPath = base_path(self::DATASET);

        if (! File::exists($datasetPath)) {
            $this->error("Dataset tidak ditemukan: {$datasetPath}");

            return self::FAILURE;
        }

        $limit = (int) $this->option('limit');
        $delayMicros = (int) round(((float) $this->option('delay')) * 1_000_000);

        $questions = collect(json_decode(File::get($datasetPath), true)['questions'])
            ->where('type', 'in-scope')
            ->values();

        if ($limit > 0) {
            $questions = $questions->take($limit);
        }

        // Every exported answer must come from the model, not from the cache.
        config(['rag.answer_cache_ttl' => 0]);

        $rows = [];
        $bar = $this->output->createProgressBar($questions->count());

        foreach ($questions as $index => $question) {
            $result = retry(3, fn (): array => $rag->ask($question['question']), 3000);

            $rows[] = [
                'question' => $question['question'],
                'answer' => $result['answer'],
                'contexts' => $result['contexts'],
                'ground_truth' => $question['ground_truth'],
            ];

            $bar->advance();

            if ($delayMicros > 0 && $index < $questions->count() - 1) {
                usleep($delayMicros);
            }
        }

        $bar->finish();
        $this->newLine(2);

        $outputPath = storage_path(self::OUTPUT);
        File::ensureDirectoryExists(dirname($outputPath));
        File::put($outputPath, json_encode($rows, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));

        $this->info(count($rows)." hasil disimpan: {$outputPath}");
        $this->line('Jalankan skrip RAGAS: python tests/rag_evaluation/ragas_evaluation.py');

        return self::SUCCESS;
    }
}

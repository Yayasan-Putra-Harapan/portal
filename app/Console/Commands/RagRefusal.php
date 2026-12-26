<?php

namespace App\Console\Commands;

use App\Services\Rag\RagEvaluator;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;

#[Signature('rag:refusal
    {--delay=2 : Jeda antar pertanyaan dalam detik}')]
#[Description('Hitung persentase pertanyaan out-of-scope yang ditolak chatbot dengan benar')]
class RagRefusal extends Command
{
    private const OUTPUT = 'app/rag_evaluation/tingkat_penolakan.json';

    public function handle(RagEvaluator $evaluator): int
    {
        $questions = $evaluator->outOfScopeQuestions(base_path(RagValidateDataset::DATASET));
        $answers = $evaluator->answers($questions, (int) round(((float) $this->option('delay')) * 1_000_000));
        $rate = $evaluator->refusalRate($answers);

        $this->table(['ID', 'Kategori', 'Ditolak', 'Jawaban'], array_map(fn (array $answer): array => [
            $answer['id'],
            $answer['category'],
            $answer['refused'] ? 'YA' : 'TIDAK',
            Str::limit($answer['answer'], 80),
        ], $answers));

        $this->info("Tingkat penolakan out-of-scope: {$rate}%");

        $path = storage_path(self::OUTPUT);
        File::ensureDirectoryExists(dirname($path));
        File::put($path, json_encode([
            'run_at' => now()->toIso8601String(),
            'chunk_size' => (int) config('rag.chunk_size'),
            'top_k' => (int) config('rag.top_k'),
            'refusal_rate' => $rate,
            'rows' => $answers,
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR));

        $this->info("Hasil disimpan: {$path}");

        return self::SUCCESS;
    }
}

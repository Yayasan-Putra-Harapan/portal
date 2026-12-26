<?php

namespace App\Console\Commands;

use App\Services\Rag\FreshnessProbe;
use App\Services\Rag\RagEvaluator;
use App\Services\Rag\RagOrchestratorService;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;

#[Signature('rag:watch-freshness
    {source : Tempat perubahan dilakukan (dashboard atau humas)}
    {operation : Jenis perubahan (create, update, atau delete)}
    {question : Pertanyaan pengunjung mengenai konten tersebut}
    {text : Kutipan yang harus muncul (create/update) atau hilang (delete)}
    {--timeout=300 : Batas waktu tunggu dalam detik}')]
#[Description('Ukur waktu perubahan manual dari dashboard atau Humas sampai tercermin pada chatbot')]
class RagWatchFreshness extends Command
{
    private const OUTPUT = 'app/rag_evaluation/uji_kesegaran_manual.csv';

    public function handle(FreshnessProbe $probe, RagOrchestratorService $rag): int
    {
        $source = (string) $this->argument('source');
        $operation = (string) $this->argument('operation');
        $question = (string) $this->argument('question');
        $text = (string) $this->argument('text');

        if (! in_array($source, ['dashboard', 'humas'], true) || ! in_array($operation, ['create', 'update', 'delete'], true)) {
            $this->error('Sumber harus dashboard/humas dan operasi harus create/update/delete.');

            return self::INVALID;
        }

        $shouldAppear = $operation !== 'delete';

        // Also warms the question vector, so its API call is not timed.
        if ($probe->isRetrievable($question, $text) === $shouldAppear) {
            $this->error($shouldAppear
                ? 'Kutipan sudah ditemukan sebelum perubahan dilakukan; gunakan kutipan lain.'
                : 'Kutipan tidak ditemukan sebelum penghapusan; periksa pertanyaan dan kutipannya.');

            return self::FAILURE;
        }

        $this->ask('Siapkan perubahan, lalu tekan Enter bersamaan dengan tombol simpan/terbitkan/hapus');
        $startedAt = microtime(true);
        $this->line('Menunggu perubahan tercermin...');

        $searchableMs = $probe->waitUntil($question, $text, $shouldAppear, $startedAt, (int) $this->option('timeout'), 500);
        config(['rag.answer_cache_ttl' => 0]);
        $answer = $rag->ask($question)['answer'];
        $passed = $searchableMs !== null && RagEvaluator::containsPassage($answer, $text) === $shouldAppear;

        $this->line("Jawaban: {$answer}");
        $this->line('Waktu sampai tercermin: '.($searchableMs === null ? 'melewati batas waktu' : "{$searchableMs} ms"));
        $this->line('Jawaban sesuai perubahan: '.($passed ? 'YA' : 'TIDAK (periksa jawaban, mungkin hanya beda penulisan)'));

        $path = storage_path(self::OUTPUT);
        File::ensureDirectoryExists(dirname($path));

        if (! File::exists($path)) {
            File::put($path, "run_at,source,operation,searchable_ms,passed,question,answer\n");
        }

        $quote = fn (string $value): string => '"'.str_replace('"', '""', Str::squish($value)).'"';
        File::append($path, implode(',', [
            now()->toIso8601String(), $source, $operation, $searchableMs ?? '', (int) $passed, $quote($question), $quote($answer),
        ])."\n");

        $this->info("Hasil ditambahkan: {$path}");

        return self::SUCCESS;
    }
}

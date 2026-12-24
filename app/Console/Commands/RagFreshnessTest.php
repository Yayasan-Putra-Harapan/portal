<?php

namespace App\Console\Commands;

use App\Jobs\DeleteContentVectorJob;
use App\Jobs\SyncContentVectorJob;
use App\Models\News;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;

#[Signature('rag:freshness-test
    {--iterations=10 : Jumlah pengulangan per operasi}
    {--delay=0 : Jeda antar operasi dalam detik}')]
#[Description('Uji kesegaran informasi: create/update/delete berulang dan ukur latensi indeks')]
class RagFreshnessTest extends Command
{
    private const OUTPUT = 'app/rag_evaluation/uji_kesegaran.csv';

    public function handle(): int
    {
        $iterations = (int) $this->option('iterations');
        $delayMicros = (int) round(((float) $this->option('delay')) * 1_000_000);

        $results = ['create' => [], 'update' => [], 'delete' => []];
        $contents = [];

        $bar = $this->output->createProgressBar($iterations * 3);

        for ($i = 1; $i <= $iterations; $i++) {
            $start = microtime(true);

            $content = News::create([
                'title' => "Uji Kesegaran {$i}",
                'slug' => 'uji-kesegaran-'.Str::lower(Str::random(8)),
                'body' => "Konten uji kesegaran informasi nomor {$i}. ".str_repeat('Informasi tambahan untuk pengujian pipeline indeks vektor. ', 5),
                'is_published' => true,
                'published_at' => now(),
                'indexing_status' => 'pending',
            ]);

            retry(3, fn () => SyncContentVectorJob::dispatchSync($content->getMorphClass(), $content->getKey()), 2000);

            $results['create'][] = $this->elapsedMs($start);
            $contents[] = $content;
            $bar->advance();

            usleep($delayMicros);
        }

        foreach ($contents as $index => $content) {
            $start = microtime(true);

            $content->update([
                'body' => $content->body.' Pembaruan iterasi '.($index + 1).'.',
                'indexing_status' => 'pending',
            ]);

            retry(3, fn () => SyncContentVectorJob::dispatchSync($content->getMorphClass(), $content->getKey()), 2000);

            $results['update'][] = $this->elapsedMs($start);
            $bar->advance();

            usleep($delayMicros);
        }

        foreach ($contents as $content) {
            $start = microtime(true);
            $contentType = $content->getMorphClass();
            $contentId = $content->getKey();

            $content->delete();
            retry(3, fn () => DeleteContentVectorJob::dispatchSync($contentType, $contentId), 2000);

            $results['delete'][] = $this->elapsedMs($start);
            $bar->advance();

            usleep($delayMicros);
        }

        $bar->finish();
        $this->newLine(2);

        $rows = [];

        foreach ($results as $operation => $latencies) {
            if ($latencies === []) {
                continue;
            }

            $rows[] = [
                'operasi' => $operation,
                'n' => count($latencies),
                'min (ms)' => round(min($latencies), 2),
                'rata-rata (ms)' => round(array_sum($latencies) / count($latencies), 2),
                'p95 (ms)' => round($this->percentile($latencies, 95), 2),
                'maks (ms)' => round(max($latencies), 2),
            ];
        }

        $this->table(['Operasi', 'n', 'Min', 'Rata-rata', 'p95', 'Maks'], $rows);

        $outputPath = storage_path(self::OUTPUT);
        File::ensureDirectoryExists(dirname($outputPath));

        $csv = "operation,iteration,latency_ms\n";

        foreach ($results as $operation => $latencies) {
            foreach ($latencies as $iteration => $latency) {
                $csv .= "{$operation},".($iteration + 1).','.round($latency, 2)."\n";
            }
        }

        File::put($outputPath, $csv);

        $this->info("CSV disimpan: {$outputPath}");

        return self::SUCCESS;
    }

    private function elapsedMs(float $startedAt): float
    {
        return round((microtime(true) - $startedAt) * 1000, 2);
    }

    /**
     * @param  array<int, float>  $values
     */
    private function percentile(array $values, int $percentile): float
    {
        sort($values);

        $index = (int) ceil(($percentile / 100) * count($values)) - 1;

        return $values[max(0, min($index, count($values) - 1))];
    }
}

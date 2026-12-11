<?php

namespace App\Console\Commands;

use App\Jobs\DeleteContentVectorJob;
use App\Jobs\SyncContentVectorJob;
use App\Models\News;
use App\Services\Rag\RagOrchestratorService;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;

#[Signature('rag:freshness-e2e
    {--iterations=10 : Jumlah pengulangan per operasi (create/update/delete)}
    {--delay=0 : Jeda antar operasi dalam detik}')]
#[Description('Uji kesegaran end-to-end: verifikasi jawaban chatbot mencerminkan create/update/delete tanpa henti layanan')]
class RagFreshnessE2e extends Command
{
    private const OUTPUT = 'app/rag_evaluation/uji_kesegaran_e2e.csv';

    public function handle(RagOrchestratorService $rag): int
    {
        $iterations = max(1, (int) $this->option('iterations'));
        $delayMicros = (int) round(((float) $this->option('delay')) * 1_000_000);

        $rows = [];
        $records = [];

        $bar = $this->output->createProgressBar($iterations * 3);
        $bar->start();

        // CREATE: content should become answerable right after indexing.
        for ($i = 1; $i <= $iterations; $i++) {
            $marker = 'KODE'.Str::upper(Str::random(6));
            $slug = 'uji-fresh-'.Str::lower($marker);

            $news = News::create([
                'title' => "Pengumuman Uji Kesegaran {$marker}",
                'slug' => $slug,
                'body' => "<p>Biaya kegiatan ekstrakurikuler untuk {$marker} adalah Rp77.000 dan wajib dibayar sebelum tanggal 10.</p>",
                'is_published' => true,
                'published_at' => now(),
                'indexing_status' => 'pending',
            ]);

            retry(3, fn () => SyncContentVectorJob::dispatchSync($news->getMorphClass(), $news->getKey()), 2000);
            $result = $rag->ask("Berapa biaya kegiatan ekstrakurikuler {$marker}?");

            $rows[] = $this->row('create', $i, $marker, $result, fn (string $answer): bool => str_contains($answer, '77.000'));
            $records[] = ['news' => $news, 'marker' => $marker];
            $bar->advance();
            usleep($delayMicros);
        }

        // UPDATE: the stored answer must supersede the old value.
        foreach ($records as $index => $record) {
            $news = $record['news'];
            $marker = 'UPD'.Str::upper(Str::random(6));

            $news->update([
                'body' => "<p>Biaya kegiatan ekstrakurikuler untuk {$marker} adalah Rp88.000 dan wajib dibayar sebelum tanggal 12.</p>",
                'indexing_status' => 'pending',
            ]);

            retry(3, fn () => SyncContentVectorJob::dispatchSync($news->getMorphClass(), $news->getKey()), 2000);
            $result = $rag->ask("Berapa biaya kegiatan ekstrakurikuler {$marker}?");

            $rows[] = $this->row('update', $index + 1, $marker, $result, fn (string $answer): bool => str_contains($answer, '88.000'));
            $records[$index]['marker'] = $marker;
            $bar->advance();
            usleep($delayMicros);
        }

        // DELETE: the vectors must be gone, so the chatbot refuses the question.
        foreach ($records as $index => $record) {
            $news = $record['news'];
            $marker = $record['marker'];
            $contentType = $news->getMorphClass();
            $contentId = $news->getKey();

            $news->delete();
            retry(3, fn () => DeleteContentVectorJob::dispatchSync($contentType, $contentId), 2000);

            $result = $rag->ask("Berapa biaya kegiatan ekstrakurikuler {$marker}?");

            $rows[] = $this->row('delete', $index + 1, $marker, $result, fn (string $answer): bool => $result['refused']);
            $bar->advance();
            usleep($delayMicros);
        }

        $bar->finish();
        $this->newLine(2);

        $summary = [];

        foreach (['create', 'update', 'delete'] as $operation) {
            $subset = array_values(array_filter($rows, fn (array $row): bool => $row['operation'] === $operation));
            $passed = count(array_filter($subset, fn (array $row): bool => $row['passed']));
            $summary[] = [
                'operasi' => $operation,
                'lulus' => $passed,
                'total' => count($subset),
                'persentase' => round($passed / max(1, count($subset)) * 100, 2).'%',
            ];
        }

        $this->table(['Operasi', 'Lulus', 'Total', 'Persentase'], $summary);

        $overallPassed = count(array_filter($rows, fn (array $row): bool => $row['passed']));
        $overall = round($overallPassed / max(1, count($rows)) * 100, 2);
        $this->info("Keberhasilan kesegaran informasi: {$overallPassed}/".count($rows)." ({$overall}%)");

        $this->writeCsv($rows);

        return self::SUCCESS;
    }

    /**
     * @param  array{answer: string, sources: array<int, string>, contexts: array<int, string>, refused: bool}  $result
     * @param  callable(string): bool  $assertion
     * @return array<string, mixed>
     */
    private function row(string $operation, int $iteration, string $marker, array $result, callable $assertion): array
    {
        return [
            'operation' => $operation,
            'iteration' => $iteration,
            'marker' => $marker,
            'refused' => $result['refused'],
            'sources' => implode('|', $result['sources']),
            'answer' => Str::limit($result['answer'], 200),
            'passed' => $assertion($result['answer']),
        ];
    }

    /**
     * @param  array<int, array<string, mixed>>  $rows
     */
    private function writeCsv(array $rows): void
    {
        $path = storage_path(self::OUTPUT);
        File::ensureDirectoryExists(dirname($path));

        $csv = "operation,iteration,marker,refused,passed,sources,answer\n";

        foreach ($rows as $row) {
            $answer = str_replace('"', '""', (string) $row['answer']);
            $csv .= "{$row['operation']},{$row['iteration']},{$row['marker']},".(int) $row['refused'].','.(int) $row['passed'].",\"{$row['sources']}\",\"{$answer}\"\n";
        }

        File::put($path, $csv);

        $this->info("CSV disimpan: {$path}");
    }
}

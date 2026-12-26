<?php

namespace App\Console\Commands;

use App\Jobs\DeleteContentVectorJob;
use App\Jobs\SyncContentVectorJob;
use App\Models\Faq;
use App\Services\Rag\FreshnessProbe;
use App\Services\Rag\RagOrchestratorService;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;

#[Signature('rag:freshness-e2e
    {--iterations=10 : Jumlah pengulangan per operasi (create/update/delete)}
    {--timeout=60 : Batas waktu tunggu setiap perubahan dalam detik}
    {--delay=0 : Jeda antar operasi dalam detik}')]
#[Description('Uji kesegaran end-to-end melalui antrean: ukur waktu sampai konten ditemukan dan periksa jawaban chatbot')]
class RagFreshnessE2e extends Command
{
    private const OUTPUT = 'app/rag_evaluation/uji_kesegaran_e2e.csv';

    /** Distinct subjects keep the test records from crowding each other out of the Top-K. */
    private const ACTIVITIES = ['Panahan', 'Robotik', 'Karate', 'Kaligrafi', 'Futsal', 'Hadrah', 'Memasak', 'Fotografi', 'Catur', 'Berkebun'];

    public function handle(RagOrchestratorService $rag, FreshnessProbe $probe): int
    {
        $iterations = max(1, (int) $this->option('iterations'));
        $timeout = max(1, (int) $this->option('timeout'));
        $delayMicros = (int) round(((float) $this->option('delay')) * 1_000_000);

        config(['rag.answer_cache_ttl' => 0]);

        $rows = [];
        $records = [];
        $bar = $this->output->createProgressBar($iterations * 3);
        $bar->start();

        try {
            for ($i = 1; $i <= $iterations; $i++) {
                $activity = self::ACTIVITIES[($i - 1) % count(self::ACTIVITIES)].' '.Str::upper(Str::random(5));
                $question = "Berapa biaya kegiatan {$activity}?";
                $price = $this->rupiah(70000 + $i * 1000);

                $probe->isRetrievable($question, $price);
                $startedAt = microtime(true);
                $faq = Faq::create([
                    'title' => $question,
                    'slug' => 'uji-fresh-'.Str::slug($activity),
                    'body' => $this->body($activity, $price),
                    'is_published' => true,
                    'published_at' => now(),
                    'indexing_status' => 'pending',
                ]);
                $records[$i] = ['faq' => $faq, 'activity' => $activity, 'question' => $question, 'price' => $price];
                SyncContentVectorJob::dispatch($faq->getMorphClass(), $faq->getKey());

                $searchableMs = $probe->waitUntil($question, $price, true, $startedAt, $timeout);
                $rows[] = $this->row('create', $i, $activity, $searchableMs, $rag->ask($question), [$price], []);
                $bar->advance();
                usleep($delayMicros);
            }

            foreach ($records as $i => $record) {
                $price = $this->rupiah(100000 + $i * 1000);

                $startedAt = microtime(true);
                $record['faq']->update(['body' => $this->body($record['activity'], $price), 'indexing_status' => 'pending']);
                SyncContentVectorJob::dispatch($record['faq']->getMorphClass(), $record['faq']->getKey());

                $searchableMs = $probe->waitUntil($record['question'], $price, true, $startedAt, $timeout);
                $rows[] = $this->row('update', $i, $record['activity'], $searchableMs, $rag->ask($record['question']), [$price], [$record['price']]);
                $records[$i]['price'] = $price;
                $bar->advance();
                usleep($delayMicros);
            }

            foreach ($records as $i => $record) {
                $startedAt = microtime(true);
                $this->remove($record['faq']);
                unset($records[$i]);

                $searchableMs = $probe->waitUntil($record['question'], $record['price'], false, $startedAt, $timeout);
                $rows[] = $this->row('delete', $i, $record['activity'], $searchableMs, $rag->ask($record['question']), [], [$record['price']]);
                $bar->advance();
                usleep($delayMicros);
            }
        } finally {
            // An interrupted run must not leave test records in the chatbot.
            foreach ($records as $record) {
                $this->remove($record['faq']);
            }
        }

        $bar->finish();
        $this->newLine(2);

        $this->table(
            ['Operasi', 'Lulus', 'Total', 'Persentase', 'Rata-rata sampai ditemukan (ms)'],
            collect($rows)->groupBy('operation')->map(fn (Collection $group, string $operation): array => [
                $operation,
                $group->where('passed', true)->count(),
                $group->count(),
                round($group->where('passed', true)->count() / $group->count() * 100, 2).'%',
                round((float) $group->whereNotNull('searchable_ms')->avg('searchable_ms'), 2),
            ])->all(),
        );

        $passed = collect($rows)->where('passed', true)->count();
        $this->info("Keberhasilan kesegaran informasi: {$passed}/".count($rows).' ('.round($passed / count($rows) * 100, 2).'%)');

        if (collect($rows)->contains('searchable_ms', null)) {
            $this->warn('Ada perubahan yang melewati batas waktu. Pastikan pekerja antrean (queue:work) berjalan.');
        }

        $this->writeCsv($rows);

        return self::SUCCESS;
    }

    private function body(string $activity, string $price): string
    {
        return "<p>Biaya kegiatan {$activity} adalah Rp{$price} dan dibayar sebelum tanggal 10.</p>";
    }

    private function remove(Faq $faq): void
    {
        $contentType = $faq->getMorphClass();
        $contentId = $faq->getKey();

        $faq->delete();
        DeleteContentVectorJob::dispatch($contentType, $contentId);
    }

    /**
     * Format an integer amount with Indonesian thousands separators (e.g. 77000 -> "77.000").
     */
    private function rupiah(int $amount): string
    {
        return number_format($amount, 0, ',', '.');
    }

    /**
     * @param  array{answer: string, sources: array<int, string>, contexts: array<int, string>, refused: bool}  $result
     * @param  list<string>  $expected  Text the answer must contain.
     * @param  list<string>  $outdated  Text the answer must no longer contain.
     * @return array<string, mixed>
     */
    private function row(string $operation, int $iteration, string $activity, ?float $searchableMs, array $result, array $expected, array $outdated): array
    {
        return [
            'operation' => $operation,
            'iteration' => $iteration,
            'marker' => $activity,
            'searchable_ms' => $searchableMs,
            'refused' => $result['refused'],
            'sources' => implode('|', $result['sources']),
            'answer' => Str::limit($result['answer'], 200),
            'passed' => $searchableMs !== null
                && collect($expected)->every(fn (string $text): bool => str_contains($result['answer'], $text))
                && ! Str::contains($result['answer'], $outdated),
        ];
    }

    /**
     * @param  array<int, array<string, mixed>>  $rows
     */
    private function writeCsv(array $rows): void
    {
        $path = storage_path(self::OUTPUT);
        File::ensureDirectoryExists(dirname($path));

        $csv = "operation,iteration,marker,searchable_ms,refused,passed,sources,answer\n";

        foreach ($rows as $row) {
            $answer = str_replace('"', '""', (string) $row['answer']);
            $csv .= "{$row['operation']},{$row['iteration']},{$row['marker']},{$row['searchable_ms']},".(int) $row['refused'].','.(int) $row['passed'].",\"{$row['sources']}\",\"{$answer}\"\n";
        }

        File::put($path, $csv);

        $this->info("CSV disimpan: {$path}");
    }
}

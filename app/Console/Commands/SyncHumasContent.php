<?php

namespace App\Console\Commands;

use App\Jobs\SyncContentVectorJob;
use App\Models\AgendaEvent;
use App\Models\Announcement;
use App\Models\News;
use App\Services\HumasClient;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Carbon;

#[Signature('humas:sync
    {--limit=50 : Jumlah item per endpoint yang ditarik}')]
#[Description('Tarik publikasi & agenda dari API Humas ke tabel lokal lalu picu indeks vektor RAG')]
class SyncHumasContent extends Command
{
    public function handle(HumasClient $humas): int
    {
        if (! $humas->enabled()) {
            $this->warn('Humas tidak dikonfigurasi (HUMAS_BASE_URL kosong); sinkronisasi dilewati.');

            return self::SUCCESS;
        }

        $limit = (int) $this->option('limit');
        $news = $announcements = $agenda = 0;

        foreach ($humas->publications(['per_page' => $limit]) as $post) {
            $slug = (string) ($post['slug'] ?? '');

            if ($slug === '' || ($post['title'] ?? '') === '') {
                continue;
            }

            $isAnnouncement = ($post['category'] ?? '') === 'pengumuman';
            $attributes = [
                'title' => (string) $post['title'],
                'excerpt' => $post['excerpt'] ?? null,
                'unit' => $post['unit'] ?? null,
                'body' => (string) ($post['body'] ?? ''),
                'is_published' => true,
                'published_at' => $post['date'] !== null ? Carbon::parse($post['date']) : now(),
            ];

            if ($isAnnouncement) {
                $record = Announcement::query()->updateOrCreate(['slug' => $slug], $attributes);
                $announcements++;
            } else {
                $record = News::query()->updateOrCreate(['slug' => $slug], $attributes);
                $news++;
            }

            $this->indexIfChanged($record);
        }

        foreach ($humas->agenda(['per_page' => $limit]) as $event) {
            $id = (int) ($event['id'] ?? 0);

            if ($id === 0 || ($event['title'] ?? '') === '') {
                continue;
            }

            $starts = $this->eventStart($event['date'] ?? null, $event['time'] ?? null);

            $record = AgendaEvent::query()->updateOrCreate(
                ['slug' => 'humas-agenda-'.$id],
                [
                    'title' => (string) $event['title'],
                    'excerpt' => $event['description'] ?? null,
                    'unit' => $event['unit'] ?? null,
                    'body' => (string) ($event['description'] ?? ''),
                    'event_starts_at' => $starts,
                    'event_location' => $event['location'] ?? null,
                    'is_published' => true,
                    'published_at' => now(),
                ],
            );

            $agenda++;
            $this->indexIfChanged($record);
        }

        $this->info("Sinkron Humas selesai: {$news} berita, {$announcements} pengumuman, {$agenda} agenda.");

        return self::SUCCESS;
    }

    private function indexIfChanged(News|Announcement|AgendaEvent $record): void
    {
        if (! $record->wasRecentlyCreated && ! $record->wasChanged()) {
            return;
        }

        $record->update(['indexing_status' => 'pending']);
        SyncContentVectorJob::dispatch($record->getMorphClass(), $record->getKey());
    }

    private function eventStart(?string $date, ?string $time): Carbon
    {
        if ($date === null) {
            return Carbon::now();
        }

        $clock = '00:00';

        if ($time !== null && preg_match('/(\d{1,2})[.:](\d{2})/', $time, $matches) === 1) {
            $clock = sprintf('%02d:%s', (int) $matches[1], $matches[2]);
        }

        try {
            return Carbon::parse(trim($date.' '.$clock));
        } catch (\Throwable) {
            return Carbon::parse($date);
        }
    }
}

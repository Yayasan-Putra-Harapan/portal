<?php

namespace App\Console\Commands;

use App\IndexingStatus;
use App\Jobs\DeleteContentVectorJob;
use App\Jobs\SyncContentVectorJob;
use App\Models\AgendaEvent;
use App\Models\Announcement;
use App\Models\News;
use App\Services\HumasClient;
use App\Services\HumasSyncStatus;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

#[Signature('humas:sync
    {--limit=100 : Jumlah item per halaman saat menarik data Humas}')]
#[Description('Tarik seluruh publikasi & agenda dari API Humas ke tabel lokal (mirror), hapus yang sudah tidak ada, lalu picu indeks vektor RAG')]
class SyncHumasContent extends Command
{
    public function handle(HumasClient $humas, HumasSyncStatus $status): int
    {
        if (! $humas->enabled()) {
            $this->warn('Humas tidak dikonfigurasi (HUMAS_BASE_URL kosong); sinkronisasi dilewati.');

            return self::SUCCESS;
        }

        $limit = max(1, (int) $this->option('limit'));

        try {
            // Fetch everything before touching the database so an outage or
            // partial response never deletes the local mirror.
            $publications = $this->fetchAll(fn (array $query): array => $humas->freshPublicationsPage($query), $limit);
            $agenda = $this->fetchAll(fn (array $query): array => $humas->freshAgendaPage($query), $limit);
        } catch (Throwable $exception) {
            Log::warning('Humas sync aborted: API unreachable.', ['error' => $exception->getMessage()]);
            $status->recordFailure($exception->getMessage());
            $this->error('Sinkronisasi dibatalkan: API Humas tidak dapat diakses ('.$exception->getMessage().').');

            return self::FAILURE;
        }

        $units = $humas->units();

        try {
            $result = DB::transaction(function () use ($publications, $agenda, $units): array {
                $news = $announcements = $agendaCount = 0;
                $newsSlugs = [];
                $announcementSlugs = [];
                $agendaSlugs = [];
                $pendingIndex = [];
                $pendingDelete = [];
                $skippedPrune = [];
                $changed = false;

                foreach ($publications as $post) {
                    $slug = (string) ($post['slug'] ?? '');

                    if ($slug === '' || ($post['title'] ?? '') === '') {
                        continue;
                    }

                    $isAnnouncement = ($post['category'] ?? '') === 'pengumuman';
                    $unit = $post['unit'] ?? null;
                    $attributes = [
                        'title' => (string) $post['title'],
                        'excerpt' => $post['excerpt'] ?? null,
                        'unit' => $unit,
                        'unit_codes' => $this->resolveUnitCodes($unit, $units) ?: null,
                        'body' => (string) ($post['body'] ?? ''),
                        'is_published' => true,
                        'published_at' => $post['date'] !== null ? Carbon::parse($post['date']) : now(),
                    ];

                    if ($isAnnouncement) {
                        $record = Announcement::query()->updateOrCreate(['slug' => $slug], $attributes);
                        $announcementSlugs[] = $slug;
                        $announcements++;
                    } else {
                        $image = $post['image'] ?? null;
                        $record = News::query()->updateOrCreate(['slug' => $slug], [
                            ...$attributes,
                            'cover_path' => $image,
                            'cover_alt' => $image !== null ? ($post['image_alt'] ?? $post['title']) : null,
                        ]);
                        $newsSlugs[] = $slug;
                        $news++;
                    }

                    $changed = $this->markForIndexing($record, $pendingIndex) || $changed;
                }

                foreach ($agenda as $event) {
                    $id = (int) ($event['id'] ?? 0);

                    if ($id === 0 || ($event['title'] ?? '') === '') {
                        continue;
                    }

                    $slug = 'humas-agenda-'.$id;
                    $record = AgendaEvent::query()->firstOrNew(['slug' => $slug]);
                    $unit = $event['unit'] ?? null;
                    $record->fill([
                        'title' => (string) $event['title'],
                        'excerpt' => $event['description'] ?? null,
                        'unit' => $unit,
                        'unit_codes' => $this->resolveUnitCodes($unit, $units) ?: null,
                        'body' => (string) ($event['description'] ?? ''),
                        'event_starts_at' => $this->eventStart($event['date'] ?? null, $event['time'] ?? null),
                        'event_location' => $event['location'] ?? null,
                        'is_published' => true,
                    ]);

                    if (! $record->exists) {
                        $record->published_at = now();
                    }

                    $record->save();

                    $agendaSlugs[] = $slug;
                    $agendaCount++;
                    $changed = $this->markForIndexing($record, $pendingIndex) || $changed;
                }

                $removed = 0;

                if ($publications !== [] && ($newsSlugs !== [] || $announcementSlugs !== [])) {
                    $removed += $this->prune(News::class, $newsSlugs, $pendingDelete);
                    $removed += $this->prune(Announcement::class, $announcementSlugs, $pendingDelete);
                } else {
                    $skippedPrune[] = 'news';
                    $skippedPrune[] = 'announcements';
                }

                if ($agenda !== [] && $agendaSlugs !== []) {
                    $removed += $this->prune(AgendaEvent::class, $agendaSlugs, $pendingDelete);
                } else {
                    $skippedPrune[] = 'agenda';
                }

                return [
                    'news' => $news,
                    'announcements' => $announcements,
                    'agenda' => $agendaCount,
                    'removed' => $removed,
                    'changed' => $changed,
                    'skipped_prune' => $skippedPrune,
                    'pending_index' => $pendingIndex,
                    'pending_delete' => $pendingDelete,
                ];
            });
        } catch (Throwable $exception) {
            Log::error('Humas sync failed while writing the mirror.', ['error' => $exception->getMessage()]);
            $status->recordFailure($exception->getMessage());
            $this->error('Sinkronisasi gagal saat menulis mirror: '.$exception->getMessage());

            return self::FAILURE;
        }

        if ($result['changed'] || $result['removed'] > 0) {
            $humas->bumpCacheVersion();
        }

        try {
            foreach ($result['pending_index'] as [$type, $id]) {
                SyncContentVectorJob::dispatch($type, $id);
            }

            foreach ($result['pending_delete'] as [$type, $id]) {
                DeleteContentVectorJob::dispatch($type, $id);
            }
        } catch (Throwable $exception) {
            Log::error('Humas sync committed the mirror but failed to queue indexing jobs.', [
                'error' => $exception->getMessage(),
            ]);
            $status->recordFailure($exception->getMessage());
            $this->error('Mirror tersinkron, tetapi gagal mengantrekan indeks RAG: '.$exception->getMessage());

            return self::FAILURE;
        }

        $status->recordSuccess([
            'news' => $result['news'],
            'announcements' => $result['announcements'],
            'agenda' => $result['agenda'],
            'removed' => $result['removed'],
        ], $result['skipped_prune']);

        $this->info("Sinkron Humas selesai: {$result['news']} berita, {$result['announcements']} pengumuman, {$result['agenda']} agenda, {$result['removed']} dihapus.");

        return self::SUCCESS;
    }

    /**
     * Pull every page from a paginated Humas endpoint.
     *
     * Stops on paginator `last_page`, an empty page, a repeated page, or when
     * a page only repeats items we already collected so an endpoint that
     * ignores the page parameter cannot loop forever.
     *
     * @param  callable(array<string, mixed>): array<string, mixed>  $fetch
     * @return list<array<string, mixed>>
     */
    private function fetchAll(callable $fetch, int $perPage): array
    {
        $items = [];
        $seen = [];
        $previousSignature = null;
        $page = 1;
        $maxPages = 100;

        while ($page <= $maxPages) {
            $result = $fetch(['per_page' => $perPage, 'page' => $page]);
            $batch = is_array($result['items'] ?? null) ? $result['items'] : $result;

            if ($batch === []) {
                break;
            }

            $signature = md5((string) json_encode($batch));

            if ($signature === $previousSignature) {
                break;
            }

            $previousSignature = $signature;
            $newItems = 0;

            foreach ($batch as $item) {
                if (! is_array($item)) {
                    continue;
                }

                if (isset($item['id'])) {
                    $key = 'id:'.$item['id'];
                } elseif (isset($item['slug']) && $item['slug'] !== '') {
                    $key = 'slug:'.$item['slug'];
                } else {
                    $key = 'hash:'.md5((string) json_encode($item));
                }

                if (isset($seen[$key])) {
                    continue;
                }

                $seen[$key] = true;
                $items[] = $item;
                $newItems++;
            }

            $lastPage = isset($result['last_page']) && is_numeric($result['last_page'])
                ? (int) $result['last_page']
                : null;

            if ($lastPage !== null && $page >= $lastPage) {
                break;
            }

            if ($newItems === 0) {
                break;
            }

            $page++;
        }

        return $items;
    }

    /**
     * Delete mirror rows that no longer exist in Humas and queue vector cleanup.
     *
     * @param  class-string<Model>  $class
     * @param  list<string>  $keepSlugs
     * @param  list<array{0: string, 1: int}>  $pendingDelete
     */
    private function prune(string $class, array $keepSlugs, array &$pendingDelete): int
    {
        /** @var Builder<Model> $query */
        $query = $class::query();

        if ($keepSlugs !== []) {
            $query->whereNotIn('slug', $keepSlugs);
        }

        $removed = 0;

        foreach ($query->get() as $record) {
            $pendingDelete[] = [$record->getMorphClass(), (int) $record->getKey()];
            $record->delete();
            $removed++;
        }

        return $removed;
    }

    /**
     * @param  list<array{0: string, 1: int}>  $pendingIndex
     */
    private function markForIndexing(News|Announcement|AgendaEvent $record, array &$pendingIndex): bool
    {
        if (! $record->wasRecentlyCreated && ! $record->wasChanged()) {
            return false;
        }

        $record->update(['indexing_status' => IndexingStatus::Pending->value]);
        $pendingIndex[] = [$record->getMorphClass(), (int) $record->getKey()];

        return true;
    }

    /**
     * Resolve unit codes mentioned in a Humas unit label (e.g. "PAUD & SD").
     *
     * @param  list<array{id:int, kode:string, nama:string, jenjang:string}>  $units
     * @return list<string>
     */
    private function resolveUnitCodes(?string $label, array $units): array
    {
        if ($label === null || trim($label) === '') {
            return [];
        }

        $codes = [];

        foreach ($units as $unit) {
            $kode = trim((string) ($unit['kode'] ?? ''));

            if ($kode === '') {
                continue;
            }

            $pattern = '/(?<![A-Za-z0-9])'.preg_quote($kode, '/').'(?![A-Za-z0-9])/i';
            $nama = trim((string) ($unit['nama'] ?? ''));

            if (preg_match($pattern, $label) === 1 || ($nama !== '' && mb_stripos($label, $nama) !== false)) {
                $codes[] = $kode;
            }
        }

        return array_values(array_unique($codes));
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
        } catch (Throwable) {
            return Carbon::parse($date);
        }
    }
}

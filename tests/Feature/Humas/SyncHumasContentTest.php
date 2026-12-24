<?php

namespace Tests\Feature\Humas;

use App\Jobs\DeleteContentVectorJob;
use App\Jobs\SyncContentVectorJob;
use App\Models\AgendaEvent;
use App\Models\Announcement;
use App\Models\News;
use App\Services\HumasSyncStatus;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request as HttpRequest;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use RuntimeException;
use Tests\TestCase;

class SyncHumasContentTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Cache::flush();

        config([
            'services.humas.base_url' => 'https://api-humas.test',
            'services.humas.internal_url' => 'https://api-humas.test',
        ]);
    }

    private function fakeHumas(): void
    {
        Http::fake([
            'api-humas.test/api/public/publikasi*' => Http::response([
                'status' => 'success',
                'data' => [[
                    'id' => 3,
                    'slug' => 'open-house-humas',
                    'judul_publikasi' => 'Open House Humas',
                    'isi_publikasi' => '<p>Kegiatan open house.</p>',
                    'jenis_publikasi' => 'Kegiatan',
                    'gambar_url' => null,
                    'published_at' => '2026-11-17',
                ]],
            ], 200),
            'api-humas.test/api/public/agenda*' => Http::response([
                'status' => 'success',
                'data' => [[
                    'id' => 12,
                    'nama_kegiatan' => 'Open House PAUD dan SD',
                    'tujuan' => 'Kunjungan kelas dan tanya jawab.',
                    'tanggal_mulai' => '2026-11-17',
                    'waktu_kegiatan' => '08.00',
                    'lokasi_kegiatan' => 'Kompleks Yayasan',
                    'label_unit' => 'PAUD & SD',
                ]],
            ], 200),
            'api-humas.test/api/public/units*' => Http::response([
                'status' => 'success',
                'data' => [
                    ['id' => 1, 'kode_unit' => 'PAUD', 'nama_unit' => 'PAUD Putra Harapan', 'jenjang' => 'PAUD'],
                    ['id' => 2, 'kode_unit' => 'SD', 'nama_unit' => 'SD Putra Harapan', 'jenjang' => 'SD'],
                    ['id' => 3, 'kode_unit' => 'PG', 'nama_unit' => 'Playgroup Putra Harapan', 'jenjang' => 'PG'],
                    ['id' => 4, 'kode_unit' => 'TK', 'nama_unit' => 'TK Putra Harapan', 'jenjang' => 'TK'],
                ],
            ], 200),
        ]);
    }

    public function test_sync_creates_news_and_agenda_and_queues_indexing(): void
    {
        $this->fakeHumas();
        Queue::fake();

        $this->artisan('humas:sync')->assertSuccessful();

        $news = News::query()->where('slug', 'open-house-humas')->first();
        $this->assertNotNull($news);
        $this->assertSame('pending', $news->indexing_status->value);

        $this->assertDatabaseHas('agenda_events', ['slug' => 'humas-agenda-12']);

        Queue::assertPushed(SyncContentVectorJob::class, 2);

        $status = app(HumasSyncStatus::class)->current();
        $this->assertNotNull($status['last_success_at']);
        $this->assertNull($status['last_error']);
        $this->assertSame(1, $status['counts']['news']);
        $this->assertSame(1, $status['counts']['agenda']);
    }

    public function test_sync_maps_cover_image_and_resolved_unit_codes(): void
    {
        Queue::fake();

        Http::fake([
            'api-humas.test/api/public/publikasi*' => Http::response([
                'status' => 'success',
                'data' => [[
                    'id' => 9,
                    'slug' => 'berita-berfoto',
                    'judul_publikasi' => 'Berita Berfoto',
                    'isi_publikasi' => '<p>Ada foto.</p>',
                    'jenis_publikasi' => 'Berita',
                    'gambar_url' => 'https://cdn.example.com/cover.jpg',
                    'published_at' => '2026-11-17',
                    'label_unit' => 'SD & PG',
                ]],
            ], 200),
            'api-humas.test/api/public/agenda*' => Http::response(['status' => 'success', 'data' => []], 200),
            'api-humas.test/api/public/units*' => Http::response([
                'status' => 'success',
                'data' => [
                    ['id' => 1, 'kode_unit' => 'SD', 'nama_unit' => 'SD Putra Harapan', 'jenjang' => 'SD'],
                    ['id' => 2, 'kode_unit' => 'PG', 'nama_unit' => 'Playgroup Putra Harapan', 'jenjang' => 'PG'],
                ],
            ], 200),
        ]);

        $this->artisan('humas:sync')->assertSuccessful();

        $news = News::query()->where('slug', 'berita-berfoto')->firstOrFail();

        $this->assertSame('https://cdn.example.com/cover.jpg', $news->cover_path);
        $this->assertSame('Berita Berfoto', $news->cover_alt);
        $this->assertSame('https://cdn.example.com/cover.jpg', $news->cover_url);
        $this->assertEqualsCanonicalizing(['SD', 'PG'], $news->unit_codes);
    }

    public function test_sync_respects_paginator_last_page_metadata(): void
    {
        Queue::fake();

        $publicationPages = [];

        Http::fake(function (HttpRequest $request) use (&$publicationPages) {
            if (str_contains($request->url(), '/api/public/agenda')) {
                return Http::response(['status' => 'success', 'data' => []], 200);
            }

            if (str_contains($request->url(), '/api/public/units')) {
                return Http::response(['status' => 'success', 'data' => []], 200);
            }

            parse_str((string) parse_url($request->url(), PHP_URL_QUERY), $query);
            $page = (int) ($query['page'] ?? 1);
            $publicationPages[] = $page;

            return Http::response([
                'status' => 'success',
                'data' => [
                    'current_page' => $page,
                    'last_page' => 2,
                    'data' => [[
                        'id' => $page,
                        'slug' => 'berita-'.$page,
                        'judul_publikasi' => 'Berita '.$page,
                        'isi_publikasi' => '<p>Isi '.$page.'</p>',
                        'jenis_publikasi' => 'Berita',
                        'published_at' => '2026-12-01',
                    ]],
                ],
            ], 200);
        });

        $this->artisan('humas:sync', ['--limit' => 1])->assertSuccessful();

        $this->assertSame([1, 2], $publicationPages);
        $this->assertSame(2, News::query()->count());
    }

    public function test_sync_stops_when_endpoint_repeats_the_same_page(): void
    {
        Queue::fake();

        $publicationRequests = 0;

        Http::fake(function (HttpRequest $request) use (&$publicationRequests) {
            if (str_contains($request->url(), '/api/public/agenda')) {
                return Http::response(['status' => 'success', 'data' => []], 200);
            }

            if (str_contains($request->url(), '/api/public/units')) {
                return Http::response(['status' => 'success', 'data' => []], 200);
            }

            $publicationRequests++;

            return Http::response([
                'status' => 'success',
                'data' => [[
                    'id' => 1,
                    'slug' => 'berita-berulang',
                    'judul_publikasi' => 'Berita Berulang',
                    'isi_publikasi' => '<p>Isi.</p>',
                    'jenis_publikasi' => 'Berita',
                    'published_at' => '2026-12-01',
                ]],
            ], 200);
        });

        $this->artisan('humas:sync', ['--limit' => 1])->assertSuccessful();

        $this->assertSame(2, $publicationRequests);
        $this->assertSame(1, News::query()->count());
    }

    public function test_sync_does_not_prune_mirror_when_humas_returns_empty_results(): void
    {
        Queue::fake();

        News::factory()->create(['slug' => 'tetap-ada']);
        Announcement::factory()->create(['slug' => 'tetap-pengumuman']);
        AgendaEvent::factory()->create(['slug' => 'humas-agenda-7']);

        Http::fake([
            'api-humas.test/api/public/*' => Http::response(['status' => 'success', 'data' => []], 200),
        ]);

        $this->artisan('humas:sync')->assertSuccessful();

        $this->assertDatabaseHas('news', ['slug' => 'tetap-ada']);
        $this->assertDatabaseHas('announcements', ['slug' => 'tetap-pengumuman']);
        $this->assertDatabaseHas('agenda_events', ['slug' => 'humas-agenda-7']);
        Queue::assertNothingPushed();

        $status = app(HumasSyncStatus::class)->current();
        $this->assertEqualsCanonicalizing(['news', 'announcements', 'agenda'], $status['skipped_prune']);
    }

    public function test_sync_records_failure_without_clearing_last_success(): void
    {
        $status = app(HumasSyncStatus::class);
        $status->recordSuccess(['news' => 2, 'announcements' => 0, 'agenda' => 1, 'removed' => 0]);
        $lastSuccess = $status->current()['last_success_at'];

        $this->assertNotNull($lastSuccess);

        Http::fake(fn (): mixed => Http::response([], 500));

        $this->artisan('humas:sync')->assertFailed();

        $current = $status->current();
        $this->assertSame($lastSuccess, $current['last_success_at']);
        $this->assertNotNull($current['last_error']);
    }

    public function test_sync_is_idempotent_and_skips_unchanged_content(): void
    {
        $this->fakeHumas();
        Queue::fake();

        $this->artisan('humas:sync')->assertSuccessful();
        $this->artisan('humas:sync')->assertSuccessful();

        // Only the first run changes content; the second must not re-queue.
        Queue::assertPushed(SyncContentVectorJob::class, 2);
        $this->assertSame(1, News::query()->where('slug', 'open-house-humas')->count());
        $this->assertSame(1, AgendaEvent::query()->where('slug', 'humas-agenda-12')->count());
    }

    public function test_sync_rolls_back_mirror_and_queues_nothing_when_a_write_fails(): void
    {
        $this->fakeHumas();
        Queue::fake();

        $event = 'eloquent.creating: '.AgendaEvent::class;

        Event::listen($event, function (): void {
            throw new RuntimeException('Gagal menulis agenda.');
        });

        try {
            $this->artisan('humas:sync')->assertFailed();
        } finally {
            Event::forget($event);
        }

        $this->assertSame(0, News::query()->count());
        $this->assertSame(0, AgendaEvent::query()->count());
        Queue::assertNothingPushed();

        $status = app(HumasSyncStatus::class)->current();
        $this->assertNull($status['last_success_at']);
        $this->assertNotNull($status['last_error']);
    }

    public function test_sync_prunes_only_the_endpoint_that_returned_results(): void
    {
        Queue::fake();

        News::factory()->create(['slug' => 'tetap-ada']);
        Announcement::factory()->create(['slug' => 'tetap-pengumuman']);
        AgendaEvent::factory()->create(['slug' => 'humas-agenda-99']);

        Http::fake([
            'api-humas.test/api/public/publikasi*' => Http::response(['status' => 'success', 'data' => []], 200),
            'api-humas.test/api/public/agenda*' => Http::response([
                'status' => 'success',
                'data' => [[
                    'id' => 12,
                    'nama_kegiatan' => 'Agenda Masih Ada',
                    'tujuan' => 'Kegiatan.',
                    'tanggal_mulai' => '2026-11-17',
                    'waktu_kegiatan' => '08.00',
                    'lokasi_kegiatan' => 'Kompleks Yayasan',
                ]],
            ], 200),
            'api-humas.test/api/public/units*' => Http::response(['status' => 'success', 'data' => []], 200),
        ]);

        $this->artisan('humas:sync')->assertSuccessful();

        $this->assertDatabaseHas('news', ['slug' => 'tetap-ada']);
        $this->assertDatabaseHas('announcements', ['slug' => 'tetap-pengumuman']);
        $this->assertDatabaseMissing('agenda_events', ['slug' => 'humas-agenda-99']);
        $this->assertDatabaseHas('agenda_events', ['slug' => 'humas-agenda-12']);

        $status = app(HumasSyncStatus::class)->current();
        $this->assertEqualsCanonicalizing(['news', 'announcements'], $status['skipped_prune']);
    }

    public function test_sync_skips_when_humas_disabled(): void
    {
        $this->fakeHumas();
        Queue::fake();
        config(['services.humas.base_url' => '']);

        $this->artisan('humas:sync')->assertSuccessful();

        Queue::assertNothingPushed();
        $this->assertSame(0, News::query()->count());
    }

    public function test_sync_pulls_every_page_from_humas(): void
    {
        Queue::fake();

        Http::fake(function (HttpRequest $request) {
            if (str_contains($request->url(), '/api/public/agenda')) {
                return Http::response(['status' => 'success', 'data' => []], 200);
            }

            parse_str((string) parse_url($request->url(), PHP_URL_QUERY), $query);
            $page = (int) ($query['page'] ?? 1);

            $items = $page === 1
                ? [
                    ['id' => 20, 'slug' => 'berita-1', 'judul_publikasi' => 'Berita 1', 'isi_publikasi' => '<p>1</p>', 'jenis_publikasi' => 'Berita', 'published_at' => '2026-12-01'],
                    ['id' => 21, 'slug' => 'berita-2', 'judul_publikasi' => 'Berita 2', 'isi_publikasi' => '<p>2</p>', 'jenis_publikasi' => 'Berita', 'published_at' => '2026-12-02'],
                ]
                : ($page === 2
                    ? [['id' => 22, 'slug' => 'berita-3', 'judul_publikasi' => 'Berita 3', 'isi_publikasi' => '<p>3</p>', 'jenis_publikasi' => 'Berita', 'published_at' => '2026-12-03']]
                    : []);

            return Http::response(['status' => 'success', 'data' => $items], 200);
        });

        $this->artisan('humas:sync', ['--limit' => 2])->assertSuccessful();

        $this->assertSame(3, News::query()->count());
        $this->assertDatabaseHas('news', ['slug' => 'berita-3']);
    }

    public function test_sync_prunes_mirror_rows_removed_from_humas(): void
    {
        $this->fakeHumas();
        Queue::fake();

        News::factory()->create(['slug' => 'sudah-dihapus']);
        Announcement::factory()->create(['slug' => 'pengumuman-lama']);
        AgendaEvent::factory()->create(['slug' => 'humas-agenda-99']);

        $this->artisan('humas:sync')->assertSuccessful();

        $this->assertDatabaseMissing('news', ['slug' => 'sudah-dihapus']);
        $this->assertDatabaseMissing('announcements', ['slug' => 'pengumuman-lama']);
        $this->assertDatabaseMissing('agenda_events', ['slug' => 'humas-agenda-99']);

        Queue::assertPushed(DeleteContentVectorJob::class, 3);
        Queue::assertPushed(DeleteContentVectorJob::class, fn (DeleteContentVectorJob $job): bool => $job->contentType === 'news');
    }

    public function test_sync_aborts_without_touching_mirror_when_humas_fails(): void
    {
        Queue::fake();

        News::factory()->create(['slug' => 'tetap-ada']);

        Http::fake(fn (): mixed => Http::response([], 500));

        $this->artisan('humas:sync')->assertFailed();

        $this->assertDatabaseHas('news', ['slug' => 'tetap-ada']);
        Queue::assertNothingPushed();
    }

    public function test_sync_bumps_humas_cache_version_only_when_content_changes(): void
    {
        $this->fakeHumas();
        Queue::fake();

        $this->assertSame(1, (int) Cache::get('humas:cache_version', 1));

        $this->artisan('humas:sync')->assertSuccessful();
        $this->assertSame(2, (int) Cache::get('humas:cache_version'));

        $this->artisan('humas:sync')->assertSuccessful();
        $this->assertSame(2, (int) Cache::get('humas:cache_version'));
    }
}

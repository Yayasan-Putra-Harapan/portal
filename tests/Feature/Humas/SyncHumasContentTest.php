<?php

namespace Tests\Feature\Humas;

use App\Jobs\SyncContentVectorJob;
use App\Models\AgendaEvent;
use App\Models\News;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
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
        ]);
    }

    public function test_sync_creates_news_and_agenda_and_queues_indexing(): void
    {
        Queue::fake();

        $this->artisan('humas:sync')->assertSuccessful();

        $news = News::query()->where('slug', 'open-house-humas')->first();
        $this->assertNotNull($news);
        $this->assertSame('pending', $news->indexing_status->value);

        $this->assertDatabaseHas('agenda_events', ['slug' => 'humas-agenda-12']);

        Queue::assertPushed(SyncContentVectorJob::class, 2);
    }

    public function test_sync_is_idempotent_and_skips_unchanged_content(): void
    {
        Queue::fake();

        $this->artisan('humas:sync')->assertSuccessful();
        $this->artisan('humas:sync')->assertSuccessful();

        // Only the first run changes content; the second must not re-queue.
        Queue::assertPushed(SyncContentVectorJob::class, 2);
        $this->assertSame(1, News::query()->where('slug', 'open-house-humas')->count());
        $this->assertSame(1, AgendaEvent::query()->where('slug', 'humas-agenda-12')->count());
    }

    public function test_sync_skips_when_humas_disabled(): void
    {
        Queue::fake();
        config(['services.humas.base_url' => '']);

        $this->artisan('humas:sync')->assertSuccessful();

        Queue::assertNothingPushed();
        $this->assertSame(0, News::query()->count());
    }
}

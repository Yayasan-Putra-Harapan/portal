<?php

namespace Tests\Feature\Humas;

use App\Models\AgendaEvent;
use App\Models\News;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class PublicContentFromHumasTest extends TestCase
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
                    'id' => 1,
                    'slug' => 'dari-humas',
                    'judul_publikasi' => 'Dari Humas',
                    'isi_publikasi' => '<p>Isi dari Humas.</p>',
                    'jenis_publikasi' => 'Kegiatan',
                    'gambar_url' => null,
                    'published_at' => '2026-12-01',
                ]],
            ], 200),
            'api-humas.test/api/public/agenda*' => Http::response([
                'status' => 'success',
                'data' => [[
                    'id' => 12,
                    'nama_kegiatan' => 'Open House Humas',
                    'tanggal_mulai' => '2026-11-17',
                    'waktu_kegiatan' => '08.00',
                    'lokasi_kegiatan' => 'Kompleks Yayasan',
                    'label_unit' => 'PAUD & SD',
                ]],
            ], 200),
            'api-humas.test/api/public/galeri*' => Http::response([
                'status' => 'success',
                'data' => [[
                    'judul_publikasi' => 'Foto Kegiatan',
                    'gambar_url' => 'https://cdn.example.com/a.jpg',
                    'jenis_publikasi' => 'Kegiatan',
                ]],
            ], 200),
            'api-humas.test/api/public/units*' => Http::response(['status' => 'success', 'data' => []], 200),
        ]);
    }

    public function test_home_uses_publications_from_humas(): void
    {
        $this->get(route('home'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('public/home')
                ->where('news.0.title', 'Dari Humas'));
    }

    public function test_news_index_uses_humas(): void
    {
        $this->get(route('public.berita.index'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('public/news-index')
                ->where('posts.0.slug', 'dari-humas'));
    }

    public function test_agenda_uses_humas(): void
    {
        $this->get(route('public.agenda'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('public/agenda')
                ->where('events.0.title', 'Open House Humas'));
    }

    public function test_gallery_uses_humas(): void
    {
        $this->get(route('public.galeri'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('public/gallery')
                ->where('items.0.src', 'https://cdn.example.com/a.jpg'));
    }

    public function test_news_index_forwards_unit_filter_to_humas(): void
    {
        $this->get(route('public.berita.index', ['unit_id' => 4]))->assertOk();

        Http::assertSent(fn ($request): bool => str_contains($request->url(), 'publikasi')
            && str_contains($request->url(), 'unit_id=4'));
    }

    public function test_agenda_forwards_unit_filter_to_humas(): void
    {
        $this->get(route('public.agenda', ['unit_id' => 4]))->assertOk();

        Http::assertSent(fn ($request): bool => str_contains($request->url(), 'agenda')
            && str_contains($request->url(), 'unit_id=4'));
    }

    public function test_news_detail_uses_humas_body(): void
    {
        $this->get(route('public.berita.show', 'dari-humas'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('public/post-show')
                ->where('post.title', 'Dari Humas')
                ->where('post.body_html', '<p>Isi dari Humas.</p>'));
    }

    public function test_falls_back_to_database_when_humas_disabled(): void
    {
        config(['services.humas.base_url' => '']);

        News::factory()->create([
            'title' => 'Berita Lokal',
            'slug' => 'berita-lokal',
            'is_published' => true,
            'published_at' => now(),
        ]);

        $this->get(route('home'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('public/home')
                ->where('news.0.title', 'Berita Lokal'));
    }

    public function test_agenda_falls_back_to_database_when_humas_disabled(): void
    {
        config(['services.humas.base_url' => '']);

        AgendaEvent::factory()->create([
            'title' => 'Agenda Lokal',
            'is_published' => true,
            'event_starts_at' => now()->addDay(),
        ]);

        $this->get(route('public.agenda'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('events.0.title', 'Agenda Lokal'));
    }
}

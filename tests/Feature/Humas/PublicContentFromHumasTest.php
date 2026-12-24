<?php

namespace Tests\Feature\Humas;

use App\Models\AgendaEvent;
use App\Models\Announcement;
use App\Models\GalleryItem;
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
    }

    private function fakeHumas(): void
    {
        Http::fake([
            'api-humas.test/api/public/publikasi*' => Http::response([
                'status' => 'success',
                'data' => [[
                    'id' => 1,
                    'slug' => 'dari-humas-live',
                    'judul_publikasi' => 'Dari Humas Live',
                    'isi_publikasi' => '<p>Isi Humas live.</p>',
                    'jenis_publikasi' => 'Berita',
                    'published_at' => '2026-12-01',
                ]],
            ], 200),
            'api-humas.test/api/public/agenda*' => Http::response([
                'status' => 'success',
                'data' => [[
                    'id' => 12,
                    'nama_kegiatan' => 'Agenda Humas Live',
                    'tanggal_mulai' => '2026-11-17',
                    'waktu_kegiatan' => '08.00',
                    'lokasi_kegiatan' => 'Kompleks Yayasan',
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
            'api-humas.test/api/public/units*' => Http::response([
                'status' => 'success',
                'data' => [
                    ['id' => 3, 'kode_unit' => 'SD', 'nama_unit' => 'SD Putra Harapan', 'jenjang' => 'SD'],
                    ['id' => 4, 'kode_unit' => 'SMP', 'nama_unit' => 'SMP Putra Harapan', 'jenjang' => 'SMP'],
                ],
            ], 200),
        ]);
    }

    private function seedMirror(): void
    {
        News::factory()->create([
            'slug' => 'dari-mirror',
            'title' => 'Dari Mirror',
            'excerpt' => 'Ringkasan mirror.',
            'body' => '<p>Isi mirror.</p>',
            'is_published' => true,
            'published_at' => now()->subDay(),
        ]);
        Announcement::factory()->create([
            'slug' => 'pengumuman-mirror',
            'title' => 'Pengumuman Mirror',
            'is_published' => true,
            'published_at' => now()->subDay(),
        ]);
        AgendaEvent::factory()->create([
            'slug' => 'humas-agenda-12',
            'title' => 'Agenda Mirror',
            'unit' => 'SD & PG & TK',
            'unit_codes' => ['SD', 'PG', 'TK'],
            'excerpt' => 'Kegiatan mirror.',
            'event_starts_at' => now()->addDays(2),
            'is_published' => true,
        ]);
    }

    public function test_home_uses_mirror_and_never_live_humas_for_news_and_agenda(): void
    {
        $this->fakeHumas();
        $this->seedMirror();

        $this->get(route('home'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('public/home')
                ->where('news.0.title', 'Dari Mirror')
                ->where('agenda.0.title', 'Agenda Mirror'));

        Http::assertNotSent(fn ($request): bool => str_contains($request->url(), '/api/public/publikasi')
            || str_contains($request->url(), '/api/public/agenda'));
    }

    public function test_news_pages_read_from_mirror(): void
    {
        $this->fakeHumas();
        $this->seedMirror();

        $this->get(route('public.berita.index'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('public/news-index')
                ->where('posts.0.slug', 'dari-mirror'));

        $this->get(route('public.berita.show', 'dari-mirror'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('public/post-show')
                ->where('post.title', 'Dari Mirror')
                ->where('post.body_html', '<p>Isi mirror.</p>'));
    }

    public function test_announcement_pages_read_from_mirror(): void
    {
        $this->fakeHumas();
        $this->seedMirror();

        $this->get(route('public.pengumuman.index'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('public/announcements')
                ->where('posts.0.slug', 'pengumuman-mirror'));

        $this->get(route('public.pengumuman.show', 'pengumuman-mirror'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('public/post-show')
                ->where('post.title', 'Pengumuman Mirror'));
    }

    public function test_agenda_reads_from_mirror(): void
    {
        $this->fakeHumas();
        $this->seedMirror();

        $this->get(route('public.agenda'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('public/agenda')
                ->where('events.0.title', 'Agenda Mirror'));
    }

    public function test_unit_filter_matches_mirror_unit_label(): void
    {
        $this->fakeHumas();
        $this->seedMirror();

        $this->get(route('public.agenda', ['unit_id' => 3]))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->has('events', 1)
                ->where('events.0.title', 'Agenda Mirror'));

        $this->get(route('public.agenda', ['unit_id' => 4]))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->has('events', 0));
    }

    public function test_agenda_unit_filter_ignores_label_substrings_when_unit_codes_exist(): void
    {
        $this->fakeHumas();
        $this->seedMirror();

        AgendaEvent::factory()->create([
            'slug' => 'humas-agenda-13',
            'title' => 'Agenda Unit Lain',
            'unit' => 'PAUD & SDS',
            'unit_codes' => ['SMP'],
            'event_starts_at' => now()->addDays(3),
            'is_published' => true,
        ]);

        $this->get(route('public.agenda', ['unit_id' => 3]))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->has('events', 1)
                ->where('events.0.title', 'Agenda Mirror'));
    }

    public function test_news_and_announcement_lists_are_paginated(): void
    {
        $this->fakeHumas();

        for ($i = 1; $i <= 10; $i++) {
            News::factory()->create([
                'slug' => 'berita-'.$i,
                'title' => 'Berita '.$i,
                'is_published' => true,
                'published_at' => now()->subDays($i),
            ]);
            Announcement::factory()->create([
                'slug' => 'pengumuman-'.$i,
                'title' => 'Pengumuman '.$i,
                'is_published' => true,
                'published_at' => now()->subDays($i),
            ]);
        }

        $this->get(route('public.berita.index', ['page' => 2]))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('public/news-index')
                ->has('posts', 1)
                ->where('posts.0.slug', 'berita-10')
                ->where('pagination.current_page', 2)
                ->where('pagination.last_page', 2)
                ->where('pagination.total', 10));

        $this->get(route('public.pengumuman.index', ['page' => 2]))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('public/announcements')
                ->has('posts', 1)
                ->where('posts.0.slug', 'pengumuman-10')
                ->where('pagination.current_page', 2)
                ->where('pagination.last_page', 2)
                ->where('pagination.total', 10));
    }

    public function test_gallery_falls_back_to_local_items_when_humas_returns_empty(): void
    {
        Http::fake([
            'api-humas.test/api/public/galeri*' => Http::response(['status' => 'success', 'data' => []], 200),
        ]);

        GalleryItem::factory()->create([
            'title' => 'Foto Lokal',
            'image_path' => '/images/portal/sd-1.jpg',
        ]);

        $this->get(route('public.galeri'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('public/gallery')
                ->has('items', 1)
                ->where('items.0.src', '/images/portal/sd-1.jpg')
                ->where('items.0.alt', 'Foto Lokal'));
    }

    public function test_gallery_falls_back_to_local_items_when_humas_fails(): void
    {
        Http::fake([
            'api-humas.test/api/public/galeri*' => Http::response(['message' => 'down'], 500),
        ]);

        GalleryItem::factory()->create([
            'title' => 'Foto Lokal',
            'image_path' => '/images/portal/sd-1.jpg',
        ]);

        $this->get(route('public.galeri'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('public/gallery')
                ->has('items', 1)
                ->where('items.0.src', '/images/portal/sd-1.jpg'));
    }

    public function test_gallery_uses_humas(): void
    {
        $this->fakeHumas();

        $this->get(route('public.galeri'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('public/gallery')
                ->where('items.0.src', 'https://cdn.example.com/a.jpg'));
    }

    public function test_public_pages_render_empty_states_when_mirror_is_empty(): void
    {
        $this->fakeHumas();

        $this->get(route('home'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('news', [])
                ->where('agenda', []));

        $this->get(route('public.agenda'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('events', []));
    }
}

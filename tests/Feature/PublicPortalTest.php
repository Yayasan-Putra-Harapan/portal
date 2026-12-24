<?php

namespace Tests\Feature;

use App\Models\AgendaEvent;
use App\Models\Announcement;
use App\Models\News;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Vite;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class PublicPortalTest extends TestCase
{
    use RefreshDatabase;

    public function test_static_pages_render_their_components(): void
    {
        $expected = [
            'home' => 'public/home',
            'public.profil' => 'public/profil',
            'public.units' => 'public/units',
            'public.program' => 'public/program',
            'public.berita.index' => 'public/news-index',
            'public.pengumuman.index' => 'public/announcements',
            'public.agenda' => 'public/agenda',
            'public.galeri' => 'public/gallery',
            'public.contact' => 'public/contact',
            'public.feedback.show' => 'public/feedback',
            'public.survey.index' => 'public/survey-index',
        ];

        foreach ($expected as $route => $component) {
            $this->get(route($route))
                ->assertOk()
                ->assertInertia(fn (AssertableInertia $page) => $page
                    ->component($component));
        }
    }

    /**
     * The production proxy answers 502 when response headers exceed about 4 KB.
     */
    public function test_preloaded_assets_do_not_inflate_response_headers(): void
    {
        $this->partialMock(Vite::class)
            ->shouldReceive('preloadedAssets')
            ->andReturn(['https://example.test/build/app.js' => ['rel="modulepreload"']]);

        $this->get(route('home'))
            ->assertOk()
            ->assertHeaderMissing('Link');
    }

    public function test_news_detail_passes_slug_and_kind_to_post_show(): void
    {
        News::factory()->create([
            'slug' => 'contoh-berita',
            'title' => 'Contoh Berita',
            'is_published' => true,
            'published_at' => now(),
        ]);

        $this->get(route('public.berita.show', 'contoh-berita'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('public/post-show')
                ->where('kind', 'berita')
                ->where('slug', 'contoh-berita'));
    }

    public function test_announcement_detail_passes_slug_and_kind_to_post_show(): void
    {
        Announcement::factory()->create([
            'slug' => 'contoh-pengumuman',
            'title' => 'Contoh Pengumuman',
            'is_published' => true,
            'published_at' => now(),
        ]);

        $this->get(route('public.pengumuman.show', 'contoh-pengumuman'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('public/post-show')
                ->where('kind', 'pengumuman')
                ->where('slug', 'contoh-pengumuman'));
    }

    public function test_missing_news_and_announcement_details_return_not_found(): void
    {
        $this->get(route('public.berita.show', 'tidak-ada'))->assertNotFound();
        $this->get(route('public.pengumuman.show', 'tidak-ada'))->assertNotFound();
    }

    public function test_agenda_page_separates_upcoming_and_past_events(): void
    {
        AgendaEvent::factory()->create([
            'slug' => 'agenda-lampau',
            'title' => 'Agenda Lampau',
            'is_published' => true,
            'published_at' => now(),
            'event_starts_at' => now()->subDays(3),
        ]);
        AgendaEvent::factory()->create([
            'slug' => 'agenda-mendatang',
            'title' => 'Agenda Mendatang',
            'is_published' => true,
            'published_at' => now(),
            'event_starts_at' => now()->addDays(2),
        ]);

        $this->get(route('public.agenda'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('public/agenda')
                ->has('events', 1)
                ->where('events.0.title', 'Agenda Mendatang')
                ->has('pastEvents', 1)
                ->where('pastEvents.0.title', 'Agenda Lampau'));
    }

    public function test_related_announcements_exclude_expired_items(): void
    {
        Announcement::factory()->create([
            'slug' => 'pengumuman-aktif',
            'title' => 'Pengumuman Aktif',
            'is_published' => true,
            'published_at' => now()->subDay(),
        ]);
        Announcement::factory()->create([
            'slug' => 'pengumuman-kedaluwarsa',
            'title' => 'Pengumuman Kedaluwarsa',
            'is_published' => true,
            'published_at' => now()->subDays(2),
            'expires_at' => now()->subDay(),
        ]);

        $this->get(route('public.pengumuman.show', 'pengumuman-aktif'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('public/post-show')
                ->has('related', 0));

        $this->get(route('public.pengumuman.show', 'pengumuman-kedaluwarsa'))
            ->assertNotFound();
    }

    public function test_home_pulls_latest_published_news_from_database(): void
    {
        News::factory()->create([
            'title' => 'Berita Lama',
            'slug' => 'berita-lama',
            'is_published' => true,
            'published_at' => now()->subDays(5),
        ]);
        News::factory()->create([
            'title' => 'Berita Terbaru',
            'slug' => 'berita-terbaru',
            'is_published' => true,
            'published_at' => now()->subDay(),
        ]);
        News::factory()->create([
            'title' => 'Berita Draft',
            'slug' => 'berita-draft',
            'is_published' => false,
            'published_at' => now(),
        ]);

        $this->get(route('home'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('public/home')
                ->has('news', 2)
                ->where('news.0.slug', 'berita-terbaru'));
    }
}

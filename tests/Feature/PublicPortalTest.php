<?php

namespace Tests\Feature;

use App\Models\News;
use Illuminate\Foundation\Testing\RefreshDatabase;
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

    public function test_news_detail_passes_slug_and_kind_to_post_show(): void
    {
        $this->get(route('public.berita.show', 'contoh-berita'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('public/post-show')
                ->where('kind', 'berita')
                ->where('slug', 'contoh-berita'));
    }

    public function test_announcement_detail_passes_slug_and_kind_to_post_show(): void
    {
        $this->get(route('public.pengumuman.show', 'contoh-pengumuman'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('public/post-show')
                ->where('kind', 'pengumuman')
                ->where('slug', 'contoh-pengumuman'));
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

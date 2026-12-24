<?php

namespace Tests\Feature;

use App\Models\Announcement;
use App\Models\News;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SeoTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_page_html_carries_link_preview_tags(): void
    {
        $this->get(route('public.profil'))
            ->assertOk()
            ->assertSee('<title data-inertia="">Profil Yayasan - Putra Harapan</title>', false)
            ->assertSee('<link data-inertia="canonical" rel="canonical" href="'.route('public.profil').'">', false)
            ->assertSee('property="og:image" content="'.url('/img/bagikan.jpg').'"', false);
    }

    public function test_canonical_keeps_the_page_number_but_not_filters(): void
    {
        $this->get(route('public.berita.index', ['unit_id' => 3, 'page' => 2]))
            ->assertSee('rel="canonical" href="'.route('public.berita.index').'?page=2"', false);
    }

    public function test_news_preview_uses_its_own_photo_and_escapes_text(): void
    {
        $news = News::factory()->create([
            'title' => 'Juara "Sains" </script><b>',
            'excerpt' => 'Ringkasan berita.',
            'cover_path' => '/images/portal/sd-1.jpg',
            'is_published' => true,
        ]);

        $this->get(route('public.berita.show', $news->slug))
            ->assertOk()
            ->assertSee('property="og:title" content="Juara &quot;Sains&quot; &lt;/script&gt;&lt;b&gt;"', false)
            ->assertSee('property="og:image" content="'.url('/images/portal/sd-1.jpg').'"', false)
            ->assertSee('"@type":"NewsArticle","headline":"Juara \"Sains\" \u003C/script\u003E\u003Cb\u003E"', false);
    }

    public function test_sitemap_lists_only_visible_content(): void
    {
        $published = News::factory()->create(['is_published' => true]);
        $draft = News::factory()->create(['is_published' => false]);
        $expired = Announcement::factory()->create(['is_published' => true, 'expires_at' => now()->subDay()]);

        $response = $this->get('/sitemap.xml')->assertOk();

        $this->assertStringStartsWith('application/xml', (string) $response->headers->get('Content-Type'));
        $this->assertNotFalse(simplexml_load_string((string) $response->getContent()));
        $response->assertSee(route('public.berita.show', $published->slug))
            ->assertDontSee($draft->slug)
            ->assertDontSee($expired->slug);
    }

    public function test_staging_site_stays_out_of_search_engines(): void
    {
        $this->get('/robots.txt')->assertSee('Sitemap: '.route('sitemap'));
        $this->get('/')->assertHeaderMissing('X-Robots-Tag');

        config(['seo.indexing' => false]);

        $this->get('/robots.txt')->assertSee("Disallow: /\n", false)->assertDontSee('Sitemap');
        $this->get('/')->assertHeader('X-Robots-Tag', 'noindex, nofollow');
    }
}

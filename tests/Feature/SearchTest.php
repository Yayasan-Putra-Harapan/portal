<?php

namespace Tests\Feature;

use App\Models\AgendaEvent;
use App\Models\Announcement;
use App\Models\News;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class SearchTest extends TestCase
{
    use RefreshDatabase;

    public function test_search_needs_every_word_and_puts_title_matches_first(): void
    {
        News::factory()->create(['title' => 'Kabar asrama', 'excerpt' => 'Lomba robotika nasional', 'published_at' => now(), 'is_published' => true]);
        News::factory()->create(['title' => 'Lomba Robotika', 'published_at' => now()->subMonth(), 'is_published' => true]);
        News::factory()->create(['title' => 'Lomba lari', 'excerpt' => 'Di lapangan', 'body' => '<p>Pagi hari</p>', 'is_published' => true]);

        $this->get(route('public.search', ['q' => 'robotika lomba']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('public/search')
                ->has('groups', 1)
                ->where('groups.0.label', 'Berita')
                ->has('groups.0.results', 2)
                ->where('groups.0.results.0.title', 'Lomba Robotika'));
    }

    public function test_search_leaves_out_hidden_content_and_html_markup(): void
    {
        News::factory()->create(['title' => 'Draf zebra', 'is_published' => false]);
        Announcement::factory()->create(['title' => 'Zebra lama', 'is_published' => true, 'expires_at' => now()->subDay()]);
        AgendaEvent::factory()->create(['title' => 'Rapat', 'body' => '<p class="zebra">Isi</p>']);

        $this->get(route('public.search', ['q' => 'zebra']))
            ->assertInertia(fn (Assert $page) => $page->where('groups', []));
    }

    public function test_wildcards_and_unusual_input_are_plain_text(): void
    {
        News::factory()->create(['is_published' => true]);

        $this->get(route('public.search', ['q' => '%%']))
            ->assertInertia(fn (Assert $page) => $page->where('groups', []));
        $this->get('/cari?q[]=a')->assertOk();
        $this->get('/cari?q=a')->assertInertia(fn (Assert $page) => $page->where('isSearchable', false));
    }
}

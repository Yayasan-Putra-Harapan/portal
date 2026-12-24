<?php

namespace Tests\Feature\Admin;

use App\Models\AgendaEvent;
use App\Models\Announcement;
use App\Models\News;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ContentAdminTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'services.humas.admin_url' => 'https://humas.test',
        ]);
    }

    public function test_guests_are_redirected_from_each_admin_resource(): void
    {
        foreach (['programs', 'profile', 'news', 'announcements', 'agenda'] as $resource) {
            $this->get(route("admin.{$resource}.index"))->assertRedirect(route('login'));
        }
    }

    public function test_admin_can_open_every_resource_index(): void
    {
        $user = User::factory()->create();

        foreach (['programs', 'profile', 'news', 'announcements', 'agenda'] as $resource) {
            $this->actingAs($user)
                ->get(route("admin.{$resource}.index"))
                ->assertOk();
        }
    }

    public function test_humas_content_pages_are_read_only_from_mirror_and_link_to_humas_panel(): void
    {
        $admin = User::factory()->create();

        News::factory()->create(['title' => 'Berita Humas', 'slug' => 'berita-humas', 'is_published' => true, 'indexing_status' => 'indexed']);
        Announcement::factory()->create(['title' => 'Pengumuman Humas', 'slug' => 'pengumuman-humas', 'is_published' => true]);
        AgendaEvent::factory()->create([
            'title' => 'Agenda Humas',
            'slug' => 'agenda-humas',
            'event_starts_at' => now()->addDay(),
            'event_location' => 'Aula',
            'indexing_status' => 'failed',
        ]);

        $this->actingAs($admin)
            ->get(route('admin.news.index', ['q' => 'berita']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/news/index')
                ->where('kind', 'news')
                ->where('label', 'Berita')
                ->where('manageUrl', 'https://humas.test')
                ->where('publicPath', '/berita')
                ->has('rows.data', 1)
                ->where('rows.data.0.title', 'Berita Humas')
                ->where('rows.data.0.indexing_status', 'indexed')
                ->where('filters.q', 'berita')
                ->has('syncStatus')
            );

        $this->actingAs($admin)
            ->get(route('admin.announcements.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/announcements/index')
                ->where('label', 'Pengumuman')
                ->where('rows.data.0.title', 'Pengumuman Humas')
            );

        $this->actingAs($admin)
            ->get(route('admin.agenda.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/agenda/index')
                ->where('label', 'Agenda')
                ->where('rows.data.0.title', 'Agenda Humas')
                ->where('rows.data.0.meta', 'Aula')
                ->where('rows.data.0.indexing_status', 'failed')
            );

        foreach ([
            'admin.news.create',
            'admin.news.store',
            'admin.news.edit',
            'admin.news.update',
            'admin.news.destroy',
            'admin.announcements.create',
            'admin.announcements.store',
            'admin.announcements.edit',
            'admin.announcements.update',
            'admin.announcements.destroy',
            'admin.agenda.create',
            'admin.agenda.store',
            'admin.agenda.edit',
            'admin.agenda.update',
            'admin.agenda.destroy',
        ] as $routeName) {
            $this->assertFalse(Route::has($routeName));
        }

        $this->actingAs($admin)->get('/admin/news/create')->assertNotFound();
        $this->actingAs($admin)->get('/admin/announcements/create')->assertNotFound();
        $this->actingAs($admin)->get('/admin/agenda/create')->assertNotFound();
        $this->actingAs($admin)->post('/admin/news')->assertStatus(405);
    }

    public function test_public_post_page_sanitizes_and_renders_mirror_html_body(): void
    {
        News::factory()->create([
            'slug' => 'berita-kaya',
            'title' => 'Berita Kaya',
            'body' => '<p>Aman</p><script>alert(1)</script><a href="javascript:alert(2)">klik</a>',
            'is_published' => true,
            'published_at' => now(),
        ]);

        $this->get(route('public.berita.show', 'berita-kaya'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('public/post-show')
                ->where('kind', 'berita')
                ->where('post.slug', 'berita-kaya')
                ->where('post.body_html', fn (string $html): bool => str_contains($html, '<p>Aman</p>')
                    && ! str_contains($html, '<script')
                    && ! str_contains($html, 'javascript:')));
    }
}

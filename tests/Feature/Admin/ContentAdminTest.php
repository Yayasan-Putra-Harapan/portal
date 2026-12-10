<?php

namespace Tests\Feature\Admin;

use App\IndexingStatus;
use App\Jobs\DeleteContentVectorJob;
use App\Jobs\SyncContentVectorJob;
use App\Models\AgendaEvent;
use App\Models\Announcement;
use App\Models\News;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ContentAdminTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_from_each_admin_resource(): void
    {
        foreach (['news', 'announcements', 'agenda', 'programs', 'profile'] as $resource) {
            $this->get(route("admin.{$resource}.index"))->assertRedirect(route('login'));
        }
    }

    public function test_admin_can_open_every_resource_index(): void
    {
        $user = User::factory()->create();

        foreach (['news', 'announcements', 'agenda', 'programs', 'profile'] as $resource) {
            $this->actingAs($user)
                ->get(route("admin.{$resource}.index"))
                ->assertOk();
        }
    }

    public function test_admin_can_create_news_with_cover_and_the_sync_job_is_dispatched(): void
    {
        Queue::fake();
        Storage::fake('public');

        $file = UploadedFile::fake()->image('sampul.jpg', 800, 600);

        $this->actingAs(User::factory()->create())
            ->post(route('admin.news.store'), [
                'title' => 'Berita Bergambar',
                'excerpt' => 'Ringkasan singkat berita bergambar untuk kartu portal.',
                'unit' => 'SMP Boarding School',
                'body' => '<p><strong>Paragraf</strong> berisi konten kaya hasil editor.</p>',
                'is_published' => '1',
                'is_pinned' => '0',
                'cover' => $file,
                'cover_alt' => 'Siswa berfoto bersama',
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('admin.news.index'));

        $news = News::query()->sole();

        $this->assertSame('berita-bergambar', $news->slug);
        $this->assertSame(IndexingStatus::Pending, $news->indexing_status);
        $this->assertNotNull($news->cover_path);
        $this->assertNotNull($news->cover_url);
        Storage::disk('public')->assertExists($news->cover_path);

        Queue::assertPushed(SyncContentVectorJob::class, fn (SyncContentVectorJob $job): bool => $job->contentType === (new News)->getMorphClass()
            && $job->contentId === $news->id);
    }

    public function test_store_validation_enforces_boundary_values(): void
    {
        Queue::fake();

        $this->actingAs(User::factory()->create())
            ->post(route('admin.news.store'), [
                'title' => str_repeat('a', 256),
                'body' => str_repeat('a', 19),
                'is_published' => '1',
                'is_pinned' => '0',
            ])
            ->assertSessionHasErrors(['title', 'body']);

        $this->assertSame(0, News::query()->count());
        Queue::assertNothingPushed();
    }

    public function test_agenda_store_requires_event_start(): void
    {
        Queue::fake();

        $this->actingAs(User::factory()->create())
            ->post(route('admin.agenda.store'), [
                'title' => 'Rapat Orang Tua',
                'body' => 'Rapat orang tua membahas program semester genap.',
                'is_published' => '1',
            ])
            ->assertSessionHasErrors('event_starts_at');

        $this->assertSame(0, AgendaEvent::query()->count());
    }

    public function test_admin_can_update_news_and_the_sync_job_is_dispatched(): void
    {
        Queue::fake();

        $news = News::factory()->create(['indexing_status' => 'indexed']);

        $this->actingAs(User::factory()->create())
            ->put(route('admin.news.update', $news->id), [
                'title' => 'Judul Baru',
                'slug' => $news->slug,
                'body' => 'Isi konten yang sudah diperbarui dengan cukup panjang.',
                'is_published' => '0',
                'is_pinned' => '0',
                'unit' => 'Yayasan',
            ])
            ->assertRedirect(route('admin.news.index'));

        $news->refresh();

        $this->assertSame('Judul Baru', $news->title);
        $this->assertSame(IndexingStatus::Pending, $news->indexing_status);
        $this->assertFalse($news->is_published);
        $this->assertNull($news->published_at);

        Queue::assertPushed(SyncContentVectorJob::class);
    }

    public function test_admin_can_delete_news_and_the_delete_job_is_dispatched(): void
    {
        Queue::fake();

        $news = News::factory()->create();

        $this->actingAs(User::factory()->create())
            ->delete(route('admin.news.destroy', $news->id))
            ->assertRedirect(route('admin.news.index'));

        $this->assertDatabaseMissing('news', ['id' => $news->id]);

        Queue::assertPushed(DeleteContentVectorJob::class, fn (DeleteContentVectorJob $job): bool => $job->contentType === (new News)->getMorphClass()
            && $job->contentId === $news->id);
    }

    public function test_admin_can_create_an_announcement_with_expiry(): void
    {
        Queue::fake();

        $this->actingAs(User::factory()->create())
            ->post(route('admin.announcements.store'), [
                'title' => 'Jadwal Ujian Seleksi',
                'body' => 'Ujian seleksi dilaksanakan pada tanggal 10 Januari 2027.',
                'is_published' => '1',
                'is_pinned' => '1',
                'expires_at' => '2027-01-10 08:00:00',
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('admin.announcements.index'));

        $announcement = Announcement::query()->sole();

        $this->assertTrue($announcement->is_pinned);
        $this->assertNotNull($announcement->expires_at);
        Queue::assertPushed(SyncContentVectorJob::class);
    }

    public function test_public_post_page_sanitizes_and_renders_html_body(): void
    {
        News::factory()->create([
            'slug' => 'berita-kaya',
            'body' => '<p>Aman</p><script>alert(1)</script><a href="javascript:alert(2)">klik</a>',
        ]);

        $this->get(route('public.berita.show', 'berita-kaya'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('public/post-show')
                ->where('kind', 'berita')
                ->where('post.slug', 'berita-kaya')
                ->where('post.body_html', fn (string $html): bool => str_contains($html, '<p>Aman</p>')
                    && ! str_contains($html, '<script')
                    && ! str_contains($html, 'javascript:')));
    }
}

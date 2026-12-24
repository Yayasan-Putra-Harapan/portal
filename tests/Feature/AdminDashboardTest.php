<?php

namespace Tests\Feature;

use App\Models\AgendaEvent;
use App\Models\Announcement;
use App\Models\ContentVector;
use App\Models\GalleryItem;
use App\Models\News;
use App\Models\Program;
use App\Models\RagTelemetryLog;
use App\Models\User;
use App\Services\HumasSyncStatus;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdminDashboardTest extends TestCase
{
    use RefreshDatabase;

    protected function fakeQdrant(int $points = 0, int $status = 200): void
    {
        Http::fake([
            '*/collections/*' => $status === 200
                ? Http::response([
                    'result' => [
                        'status' => 'green',
                        'points_count' => $points,
                        'config' => ['params' => ['vectors' => ['size' => 1536]]],
                    ],
                ])
                : Http::response('', $status),
        ]);
    }

    public function test_admin_lands_on_the_dashboard_with_aggregated_stats(): void
    {
        $this->fakeQdrant();

        $admin = User::factory()->create(['role' => 'admin']);

        News::factory()->count(3)->create(['is_published' => true]);
        News::factory()->create(['is_published' => false]);
        AgendaEvent::factory()->create([
            'is_published' => true,
            'event_starts_at' => now()->addDays(2),
        ]);

        $response = $this->actingAs($admin)->get('/admin');

        $response->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('admin/dashboard')
            ->where('totals.entries', 5)
            ->where('totals.content', 5)
            ->where('totals.published', 4)
            ->where('totals.drafts', 1)
            ->where('galleryCount', 0)
            ->has('counts', 5)
            ->has('recent', 5)
            ->has('upcoming', 1)
            ->has('humasSync')
            ->has('rag')
            ->has('announcementsExpiring')
        );
    }

    public function test_dashboard_counts_use_the_published_scope(): void
    {
        $this->fakeQdrant();

        $admin = User::factory()->create(['role' => 'admin']);

        News::factory()->create([
            'is_published' => true,
            'published_at' => now()->subDay(),
        ]);
        News::factory()->create([
            'is_published' => true,
            'published_at' => now()->addDay(),
        ]);
        News::factory()->create([
            'is_published' => false,
            'published_at' => now()->subDay(),
        ]);

        $this->actingAs($admin)->get('/admin')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/dashboard')
                ->where('counts.0.type', 'news')
                ->where('counts.0.total', 3)
                ->where('counts.0.published', 1)
                ->where('counts.0.drafts', 2)
                ->where('counts.0.scheduled', 1)
                ->where('counts.0.indexing.pending', 3)
                ->where('totals.published', 1)
                ->where('totals.drafts', 2)
                ->where('totals.scheduled', 1)
            );
    }

    public function test_dashboard_aggregates_gallery_rag_telemetry_and_queue_health(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $news = News::factory()->create();
        $program = Program::factory()->create();

        GalleryItem::factory()->create(['is_published' => true]);
        GalleryItem::factory()->create(['is_published' => false]);

        ContentVector::factory()->create([
            'content_type' => 'news',
            'content_id' => $news->id,
            'deterministic_key' => 'news_'.$news->id.'_chunk_0',
        ]);
        ContentVector::factory()->create([
            'content_type' => 'news',
            'content_id' => $news->id,
            'deterministic_key' => 'news_'.$news->id.'_chunk_1',
        ]);
        ContentVector::factory()->create([
            'content_type' => 'program',
            'content_id' => $program->id,
            'deterministic_key' => 'program_'.$program->id.'_chunk_0',
        ]);

        RagTelemetryLog::factory()->create([
            'operation_type' => 'chat_query',
            'llm_generation_ms' => 250,
            'total_latency_ms' => 500,
        ]);
        RagTelemetryLog::factory()->create([
            'operation_type' => 'chat_query',
            'llm_generation_ms' => null,
            'total_latency_ms' => 100,
        ]);
        RagTelemetryLog::factory()->create([
            'operation_type' => 'indexing_create',
            'total_latency_ms' => 300,
        ]);

        DB::table('jobs')->insert([
            'queue' => 'default',
            'payload' => '{}',
            'attempts' => 0,
            'reserved_at' => null,
            'available_at' => now()->timestamp,
            'created_at' => now()->timestamp,
        ]);
        DB::table('failed_jobs')->insert([
            'uuid' => (string) Str::uuid(),
            'connection' => 'database',
            'queue' => 'default',
            'payload' => '{}',
            'exception' => 'boom',
            'failed_at' => now(),
        ]);

        $this->fakeQdrant(42);

        $this->actingAs($admin)->get('/admin')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/dashboard')
                ->where('gallery.total', 2)
                ->where('gallery.published', 1)
                ->where('gallery.drafts', 1)
                ->where('totals.entries', 4)
                ->where('totals.content', 2)
                ->where('totals.queued_jobs', 1)
                ->where('totals.failed_jobs', 1)
                ->where('rag.chunks', 3)
                ->where('rag.sources', 2)
                ->where('rag.chat.total', 2)
                ->where('rag.chat.answered', 1)
                ->where('rag.chat.refused', 1)
                ->where('rag.chat.last_7_days', 2)
                ->where('rag.chat.avg_ms', 300)
                ->where('rag.chat.p95_ms', 500)
                ->where('rag.indexing.avg_ms', 300)
                ->where('rag.indexing.count', 1)
                ->where('rag.trend.6.chats', 2)
                ->where('rag.trend.6.indexing', 1)
                ->where('rag.qdrant.available', true)
                ->where('rag.qdrant.status', 'green')
                ->where('rag.qdrant.points', 42)
                ->where('rag.qdrant.dimension', 1536)
            );
    }

    public function test_dashboard_surfaces_announcements_expiring_within_three_days(): void
    {
        $this->fakeQdrant();

        $admin = User::factory()->create(['role' => 'admin']);

        Announcement::factory()->create([
            'is_published' => true,
            'published_at' => now()->subDay(),
            'expires_at' => now()->addDays(2),
        ]);
        Announcement::factory()->create([
            'is_published' => true,
            'published_at' => now()->subDay(),
            'expires_at' => now()->addDays(5),
        ]);
        Announcement::factory()->create([
            'is_published' => true,
            'published_at' => now()->subDay(),
            'expires_at' => now()->subDay(),
        ]);
        Announcement::factory()->create([
            'is_published' => false,
            'published_at' => now()->subDay(),
            'expires_at' => now()->addDay(),
        ]);

        $this->actingAs($admin)->get('/admin')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/dashboard')
                ->where('announcementsExpiring', 1)
            );
    }

    public function test_dashboard_surfaces_humas_sync_status(): void
    {
        $this->fakeQdrant();

        $admin = User::factory()->create(['role' => 'admin']);

        app(HumasSyncStatus::class)->recordSuccess([
            'news' => 3,
            'announcements' => 2,
            'agenda' => 1,
            'removed' => 4,
        ], ['agenda']);

        $this->actingAs($admin)->get('/admin')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/dashboard')
                ->where('humasSync.last_error', null)
                ->where('humasSync.counts.news', 3)
                ->where('humasSync.counts.announcements', 2)
                ->where('humasSync.counts.agenda', 1)
                ->where('humasSync.counts.removed', 4)
                ->where('humasSync.skipped_prune', ['agenda'])
            );
    }

    public function test_dashboard_reports_an_unreachable_qdrant_without_failing(): void
    {
        $this->fakeQdrant(status: 503);

        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($admin)->get('/admin')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/dashboard')
                ->where('rag.qdrant.available', false)
                ->where('rag.qdrant.error', 'Qdrant menolak permintaan (503).')
            );
    }

    public function test_non_admin_cannot_open_the_dashboard(): void
    {
        $this->fakeQdrant();

        $user = User::factory()->create(['role' => 'guru']);

        $this->actingAs($user)->get('/admin')->assertForbidden();
    }
}

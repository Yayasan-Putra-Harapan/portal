<?php

namespace Tests\Feature;

use App\Models\AgendaEvent;
use App\Models\News;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdminDashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_lands_on_the_dashboard_with_aggregated_stats(): void
    {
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
            ->where('totals.published', 4)
            ->where('totals.drafts', 1)
            ->has('counts', 5)
            ->has('recent', 5)
            ->has('upcoming', 1)
        );
    }

    public function test_non_admin_cannot_open_the_dashboard(): void
    {
        $user = User::factory()->create(['role' => 'guru']);

        $this->actingAs($user)->get('/admin')->assertForbidden();
    }
}

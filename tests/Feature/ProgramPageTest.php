<?php

namespace Tests\Feature;

use App\Jobs\SyncContentVectorJob;
use App\Models\Program;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ProgramPageTest extends TestCase
{
    use RefreshDatabase;

    public function test_program_page_shows_only_published_programs_in_order_with_sanitised_body(): void
    {
        Program::factory()->create([
            'slug' => 'program-kedua',
            'title' => 'Program Kedua',
            'sort_order' => 2,
            'is_published' => true,
            'published_at' => now(),
            'excerpt' => 'Ringkasan program kedua.',
            'unit' => 'SMP · SMA',
            'body' => '<p>Aman</p><script>alert(1)</script>',
        ]);

        Program::factory()->create([
            'slug' => 'program-pertama',
            'title' => 'Program Pertama',
            'sort_order' => 1,
            'is_published' => true,
            'published_at' => now(),
            'excerpt' => null,
            'unit' => 'PAUD · SD',
            'body' => '<p>Isi program pertama.</p>',
        ]);

        Program::factory()->create([
            'slug' => 'program-draf',
            'title' => 'Program Draf',
            'sort_order' => 0,
            'is_published' => false,
            'published_at' => null,
            'body' => '<p>Belum terbit.</p>',
        ]);

        $this->get(route('public.program'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('public/program')
                ->has('programs', 2)
                ->where('programs.0.slug', 'program-pertama')
                ->where('programs.0.unit', 'PAUD · SD')
                ->where('programs.1.slug', 'program-kedua')
                ->where('programs.1.body_html', fn (string $html): bool => str_contains($html, '<p>Aman</p>')
                    && ! str_contains($html, '<script'))
            );
    }

    public function test_home_page_lists_published_program_cards(): void
    {
        Program::factory()->create([
            'title' => 'Literasi Numerasi',
            'slug' => 'literasi-numerasi',
            'excerpt' => 'Membaca dan bernalar angka.',
            'unit' => 'SD · SMP · SMA',
            'sort_order' => 1,
            'is_published' => true,
            'published_at' => now(),
        ]);

        $this->get(route('home'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('public/home')
                ->has('programs', 1)
                ->where('programs.0.title', 'Literasi Numerasi')
                ->where('programs.0.unit', 'SD · SMP · SMA')
            );
    }

    public function test_admin_can_manage_programs_from_the_existing_resource(): void
    {
        Queue::fake();

        $this->actingAs(User::factory()->create())
            ->post(route('admin.programs.store'), [
                'title' => 'Program Baru',
                'excerpt' => 'Ringkasan program baru.',
                'unit' => 'SD · SMP',
                'sort_order' => '3',
                'body' => '<p>Isi program baru yang cukup panjang untuk lolos validasi.</p>',
                'is_published' => '1',
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('admin.programs.index'));

        $program = Program::query()->sole();

        $this->assertSame('Program Baru', $program->title);
        $this->assertSame('SD · SMP', $program->unit);
        $this->assertSame(3, $program->sort_order);
        $this->assertTrue($program->is_published);
        Queue::assertPushed(SyncContentVectorJob::class);
    }

    public function test_program_jenjang_is_normalised_to_the_official_labels(): void
    {
        Queue::fake();

        $this->actingAs(User::factory()->create())
            ->post(route('admin.programs.store'), [
                'title' => 'Program Lintas Jenjang',
                'unit' => 'SMA · Ngawur · TPA · SMA',
                'body' => '<p>Isi program lintas jenjang yang cukup panjang untuk lolos validasi.</p>',
                'is_published' => '1',
            ])
            ->assertSessionHasNoErrors();

        $this->assertSame('TPA · SMA', Program::query()->sole()->unit);
    }
}

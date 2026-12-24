<?php

namespace Tests\Feature\Admin;

use App\Models\EducationUnit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class EducationUnitAdminTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @return list<array<string, mixed>>
     */
    private function payload(): array
    {
        return array_map(fn (array $unit): array => [
            'id' => null,
            'slug' => $unit['slug'],
            'level' => $unit['level'],
            'name' => $unit['name'].' Baru',
            'ages' => $unit['ages'],
            'tagline' => $unit['tagline'],
            'description' => $unit['description'],
            'programs' => $unit['programs'],
            'address' => $unit['address'],
            'phone' => $unit['phone'],
            'email' => $unit['email'],
            'website' => $unit['website'],
            'photo_alt' => $unit['photo_alt'],
            'caption' => $unit['caption'],
            'remove_photo' => false,
        ], EducationUnit::defaults());
    }

    public function test_guests_and_non_admins_cannot_manage_education_units(): void
    {
        $this->get(route('admin.profil.jenjang.edit'))->assertRedirect(route('login'));
        $this->put(route('admin.profil.jenjang.update'), ['units' => $this->payload()])->assertRedirect(route('login'));

        $member = User::factory()->withRole('guru')->create();

        $this->actingAs($member)->get(route('admin.profil.jenjang.edit'))->assertForbidden();
    }

    public function test_admin_sees_the_editor_with_defaults_when_no_rows_exist(): void
    {
        $this->actingAs(User::factory()->create())
            ->get(route('admin.profil.jenjang.edit'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/profil/jenjang')
                ->has('units', 6)
                ->where('units.0.slug', 'tpa')
                ->where('units.0.name', 'Taman Penitipan Anak')
                ->where('tab', 'tpa')
                ->where('updated_at', null)
            );
    }

    public function test_admin_can_save_every_unit_and_the_public_portal_uses_the_new_content(): void
    {
        $this->actingAs(User::factory()->create())
            ->put(route('admin.profil.jenjang.update', ['tab' => 'sd']), ['units' => $this->payload()])
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('admin.profil.jenjang.edit', ['tab' => 'sd']));

        $this->assertSame(6, EducationUnit::query()->count());

        $sd = EducationUnit::query()->where('slug', 'sd')->sole();

        $this->assertSame('SD Putra Harapan Baru', $sd->name);
        $this->assertSame(4, $sd->sort_order);
        $this->assertSame(EducationUnit::defaults()[3]['programs'], $sd->programs);

        $this->get(route('public.units'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('public/units')
                ->where('portalUnits.3.name', 'SD Putra Harapan Baru')
            );
    }

    public function test_update_validates_required_fields_and_boundaries(): void
    {
        $this->actingAs(User::factory()->create())
            ->put(route('admin.profil.jenjang.update'), [
                'units' => [[
                    'slug' => 'tpa',
                    'level' => '',
                    'name' => '',
                    'ages' => '',
                    'tagline' => '',
                    'description' => '',
                    'programs' => [],
                    'email' => 'bukan-email',
                    'website' => 'bukan-url',
                ]],
            ])
            ->assertSessionHasErrors([
                'units.0.level',
                'units.0.name',
                'units.0.ages',
                'units.0.tagline',
                'units.0.description',
                'units.0.programs',
                'units.0.email',
                'units.0.website',
            ]);

        $this->assertSame(0, EducationUnit::query()->count());
    }

    public function test_admin_can_upload_a_new_unit_photo(): void
    {
        Storage::fake('public');

        $unit = EducationUnit::factory()->create([
            'slug' => 'sd',
            'photo_path' => '/images/portal/sd-4.jpg',
        ]);

        $payload = [[
            'id' => $unit->id,
            'slug' => $unit->slug,
            'level' => $unit->level,
            'name' => $unit->name,
            'ages' => $unit->ages,
            'tagline' => $unit->tagline,
            'description' => $unit->description,
            'programs' => $unit->programs,
            'address' => $unit->address,
            'phone' => $unit->phone,
            'email' => $unit->email,
            'website' => $unit->website,
            'photo_alt' => $unit->photo_alt,
            'caption' => $unit->caption,
            'photo' => UploadedFile::fake()->image('unit.jpg', 800, 600),
            'remove_photo' => false,
        ]];

        $this->actingAs(User::factory()->create())
            ->put(route('admin.profil.jenjang.update'), ['units' => $payload])
            ->assertSessionHasNoErrors();

        $unit->refresh();

        $this->assertStringStartsWith('units/', $unit->photo_path);
        Storage::disk('public')->assertExists($unit->photo_path);
    }

    public function test_public_units_fall_back_to_defaults_when_the_table_is_empty(): void
    {
        $this->get(route('public.units'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('public/units')
                ->has('portalUnits', 6)
                ->where('portalUnits.0.slug', 'tpa')
                ->where('portalUnits.4.programs.0', 'Pilihan boarding (tinggal di asrama)')
                ->where('portalUnits.5.level', 'SMA')
            );
    }

    public function test_migration_folds_boarding_units_into_smp_and_sma(): void
    {
        foreach (['smp', 'smp-boarding', 'sma', 'sma-boarding'] as $slug) {
            EducationUnit::factory()->create(['slug' => $slug, 'programs' => ['Pramuka']]);
        }

        $migration = require database_path('migrations/2026_12_24_040016_merge_boarding_units_into_smp_and_sma.php');
        $migration->up();
        $migration->up();

        $this->assertEqualsCanonicalizing(['smp', 'sma'], EducationUnit::query()->pluck('slug')->all());
        $this->assertSame(
            ['Pilihan boarding (tinggal di asrama)', 'Pramuka'],
            EducationUnit::query()->where('slug', 'smp')->sole()->programs,
        );
    }
}

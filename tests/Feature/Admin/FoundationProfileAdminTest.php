<?php

namespace Tests\Feature\Admin;

use App\Models\FoundationProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class FoundationProfileAdminTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function payload(array $overrides = []): array
    {
        return [
            'heading' => 'Judul baru tentang yayasan',
            'intro_paragraphs' => ['Paragraf pertama.', 'Paragraf kedua.'],
            'vision' => 'Visi baru yayasan.',
            'missions' => ['Misi pertama.', 'Misi kedua.'],
            'values' => [
                ['title' => 'Ikhlas', 'description' => 'Bekerja dengan niat baik.'],
                ['title' => 'Tekun', 'description' => 'Menjaga konsistensi.'],
            ],
            'board_members' => [
                ['name' => 'KH. Ahmad Fauzi', 'role' => 'Ketua yayasan'],
            ],
            'facilities_intro' => 'Pengantar fasilitas.',
            'facilities' => ['Masjid', 'Perpustakaan'],
            ...$overrides,
        ];
    }

    public function test_guests_and_non_admins_cannot_manage_the_about_page(): void
    {
        $this->get(route('admin.profil.tentang.edit'))->assertRedirect(route('login'));
        $this->put(route('admin.profil.tentang.update'), $this->payload())->assertRedirect(route('login'));

        $member = User::factory()->withRole('guru')->create();

        $this->actingAs($member)->get(route('admin.profil.tentang.edit'))->assertForbidden();
    }

    public function test_admin_sees_the_editor_with_defaults_when_no_row_exists(): void
    {
        $this->actingAs(User::factory()->create())
            ->get(route('admin.profil.tentang.edit'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/profil/tentang')
                ->where('profile.heading', FoundationProfile::defaults()['heading'])
                ->where('profile.values.0.title', 'Bertaqwa')
                ->where('tab', 'pembuka')
            );
    }

    public function test_admin_can_save_all_sections_and_they_are_persisted(): void
    {
        $this->actingAs(User::factory()->create())
            ->put(route('admin.profil.tentang.update', ['tab' => 'nilai']), $this->payload())
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('admin.profil.tentang.edit', ['tab' => 'nilai']));

        $profile = FoundationProfile::query()->sole();

        $this->assertSame('Judul baru tentang yayasan', $profile->heading);
        $this->assertSame(['Paragraf pertama.', 'Paragraf kedua.'], $profile->intro_paragraphs);
        $this->assertSame('Visi baru yayasan.', $profile->vision);
        $this->assertSame(['Misi pertama.', 'Misi kedua.'], $profile->missions);
        $this->assertSame([
            ['title' => 'Ikhlas', 'description' => 'Bekerja dengan niat baik.'],
            ['title' => 'Tekun', 'description' => 'Menjaga konsistensi.'],
        ], $profile->values);
        $this->assertSame([
            ['name' => 'KH. Ahmad Fauzi', 'role' => 'Ketua yayasan'],
        ], $profile->board_members);
        $this->assertSame('Pengantar fasilitas.', $profile->facilities_intro);
        $this->assertSame(['Masjid', 'Perpustakaan'], $profile->facilities);
    }

    public function test_update_requires_every_section_to_keep_minimum_content(): void
    {
        $this->actingAs(User::factory()->create())
            ->put(route('admin.profil.tentang.update'), [
                'heading' => '',
                'intro_paragraphs' => [],
                'vision' => '',
                'missions' => [],
                'values' => [['title' => '', 'description' => '']],
                'board_members' => [['name' => '', 'role' => '']],
                'facilities' => [],
            ])
            ->assertSessionHasErrors([
                'heading',
                'intro_paragraphs',
                'vision',
                'missions',
                'values.0.title',
                'values.0.description',
                'board_members.0.name',
                'board_members.0.role',
                'facilities',
            ]);

        $this->assertSame(0, FoundationProfile::query()->count());
    }

    public function test_public_profil_page_uses_saved_content_and_falls_back_to_defaults(): void
    {
        $this->get(route('public.profil'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('public/profil')
                ->where('profile.heading', FoundationProfile::defaults()['heading']));

        FoundationProfile::factory()->create($this->payload());

        $this->get(route('public.profil'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('public/profil')
                ->where('profile.heading', 'Judul baru tentang yayasan')
                ->where('profile.missions.0', 'Misi pertama.')
                ->where('profile.board_members.0.name', 'KH. Ahmad Fauzi'));
    }
}

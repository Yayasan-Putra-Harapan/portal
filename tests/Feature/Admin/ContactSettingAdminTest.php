<?php

namespace Tests\Feature\Admin;

use App\Models\ContactSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ContactSettingAdminTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function payload(array $overrides = []): array
    {
        return [
            ...ContactSetting::defaults(),
            ...$overrides,
        ];
    }

    public function test_guests_and_non_admins_cannot_manage_contact_settings(): void
    {
        $this->get(route('admin.profil.kontak.edit'))->assertRedirect(route('login'));
        $this->put(route('admin.profil.kontak.update'), $this->payload())->assertRedirect(route('login'));

        $member = User::factory()->withRole('guru')->create();

        $this->actingAs($member)->get(route('admin.profil.kontak.edit'))->assertForbidden();
    }

    public function test_admin_sees_the_editor_with_defaults_when_no_row_exists(): void
    {
        $this->actingAs(User::factory()->create())
            ->get(route('admin.profil.kontak.edit'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/profil/kontak')
                ->where('contact.office', ContactSetting::defaults()['office'])
                ->where('contact.ppdb_phone', ContactSetting::defaults()['ppdb_phone'])
                ->has('unitContacts', 6)
                ->where('updated_at', null)
            );
    }

    public function test_admin_can_save_contact_and_the_public_portal_uses_it(): void
    {
        $this->actingAs(User::factory()->create())
            ->put(route('admin.profil.kontak.update'), $this->payload([
                'office' => 'Jl. Baru No. 9, Purwokerto',
                'ppdb_phone' => '0812-0000-1111',
                'map_query' => 'Kantor Yayasan Putra Harapan',
                'map_note' => null,
                'ppdb_url' => 'https://ppdb.contoh.test/daftar',
            ]))
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('admin.profil.kontak.edit'));

        $contact = ContactSetting::query()->sole();

        $this->assertSame('Jl. Baru No. 9, Purwokerto', $contact->office);
        $this->assertSame('0812-0000-1111', $contact->ppdb_phone);
        $this->assertNull($contact->map_note);
        $this->assertSame('https://ppdb.contoh.test/daftar', $contact->ppdb_url);

        $this->get(route('public.contact'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('public/contact')
                ->where('contact.office', 'Jl. Baru No. 9, Purwokerto')
                ->where('contact.ppdb_phone', '0812-0000-1111')
                ->where('contact.ppdb_url', 'https://ppdb.contoh.test/daftar')
            );
    }

    public function test_update_validates_required_fields_and_boundaries(): void
    {
        $this->actingAs(User::factory()->create())
            ->put(route('admin.profil.kontak.update'), [
                'office' => '',
                'phone' => '',
                'ppdb_phone' => '',
                'email' => 'bukan-email',
                'hours' => '',
                'region' => '',
                'map_query' => '',
                'ppdb_url' => 'bukan-url',
            ])
            ->assertSessionHasErrors([
                'office',
                'phone',
                'ppdb_phone',
                'email',
                'hours',
                'region',
                'map_query',
                'ppdb_url',
            ]);

        $this->assertSame(0, ContactSetting::query()->count());
    }
}

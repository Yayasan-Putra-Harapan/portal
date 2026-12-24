<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * The portal has no password login: authentication is delegated to the
 * yayasan SSO, so this file only covers what the portal itself owns â€” showing
 * the login screen, guarding the admin panel, and signing out.
 */
class AuthenticationTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_screen_can_be_rendered(): void
    {
        $this->get(route('login'))->assertOk();
    }

    public function test_password_login_is_disabled(): void
    {
        $user = User::factory()->create();

        $this->post('/login', [
            'email' => $user->email,
            'password' => 'password',
        ]);

        $this->assertGuest();
    }

    public function test_sso_redirect_sends_the_user_to_the_identity_provider(): void
    {
        $this->get(route('sso.redirect'))
            ->assertRedirectContains('/oauth/authorize');
    }

    public function test_guests_are_redirected_to_login_from_the_admin_panel(): void
    {
        $this->get('/admin/programs')->assertRedirect(route('login'));
    }

    public function test_signed_in_non_admin_cannot_open_the_admin_panel(): void
    {
        $user = User::factory()->create(['role' => 'guru']);

        $this->actingAs($user)->get('/admin/programs')->assertForbidden();
    }

    public function test_signed_in_admin_can_open_the_admin_panel(): void
    {
        $user = User::factory()->create(['role' => 'admin']);

        $this->actingAs($user)->get('/admin/programs')->assertOk();
    }

    public function test_users_can_logout(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->post(route('sso.logout'))->assertRedirect();

        $this->assertGuest();
    }
}

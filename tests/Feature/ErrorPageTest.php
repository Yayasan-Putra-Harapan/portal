<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ErrorPageTest extends TestCase
{
    use RefreshDatabase;

    public function test_unknown_address_shows_the_portal_error_page(): void
    {
        foreach (['/tidak-ada', '/berita/tidak-ada'] as $address) {
            $this->get($address)
                ->assertNotFound()
                ->assertSee('Halaman tidak ditemukan - Putra Harapan')
                ->assertSee('noindex, follow')
                ->assertInertia(fn (Assert $page) => $page
                    ->component('public/error')
                    ->where('status', 404)
                    ->has('portalUnits')
                    ->has('contact'));
        }
    }

    public function test_json_requests_keep_a_json_error(): void
    {
        $this->getJson('/tidak-ada')->assertNotFound()->assertJsonStructure(['message']);
    }

    public function test_server_failure_shows_a_plain_page_without_details(): void
    {
        config(['app.debug' => false]);
        Route::middleware('web')->get('/uji-gagal', fn () => throw new \RuntimeException('rahasia'));

        $this->get('/uji-gagal')
            ->assertInternalServerError()
            ->assertSee('Ada gangguan di sisi kami')
            ->assertDontSee('rahasia');
    }

    public function test_throttled_form_returns_to_the_form_with_a_message(): void
    {
        Route::middleware('web')->post('/uji-batas', fn () => abort(429));

        $this->from(route('public.feedback.show'))
            ->post('/uji-batas', [], ['X-Inertia' => 'true'])
            ->assertRedirect(route('public.feedback.show'))
            ->assertStatus(303);
    }

    public function test_responses_carry_short_security_headers(): void
    {
        $response = $this->get('/')
            ->assertHeader('X-Frame-Options', 'SAMEORIGIN')
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
            ->assertHeaderMissing('Strict-Transport-Security');

        $this->assertStringContainsString("frame-ancestors 'self'", (string) $response->headers->get('Content-Security-Policy'));
    }
}

<?php

namespace App\Providers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;
use Inertia\Inertia;
use Laravel\Fortify\Fortify;

class FortifyServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureViews();
        $this->disablePasswordLogin();
    }

    /**
     * Configure Fortify views.
     *
     * Authentication is fully delegated to the yayasan SSO (see
     * SsoController): registration, password reset, email verification,
     * passkeys, and two-factor are all disabled in config/fortify.php, so the
     * login screen is the only view left to render.
     */
    private function configureViews(): void
    {
        Fortify::loginView(fn (Request $request) => Inertia::render('auth/login', [
            'status' => $request->session()->get('status'),
            'errors' => $request->session()->get('errors')?->getBag('default')->getMessages() ?? [],
        ]));
    }

    /**
     * Fortify always registers `POST /login` and `POST /logout`.
     * Re-registering the same URI and method after it replaces those
     * endpoints: sign-in is redirected to the SSO, and sign-out is routed
     * through `sso.logout`, which also ends the yayasan session instead of
     * only dropping the local one.
     */
    private function disablePasswordLogin(): void
    {
        Route::post('/login', fn () => to_route('login')->withErrors([
            'sso' => __('Masuk hanya dapat dilakukan melalui SSO yayasan.'),
        ]))->middleware('web');

        Route::post('/logout', fn () => redirect()->route('sso.logout', [], 307))->middleware('web');
    }
}

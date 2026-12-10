<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\SsoClient;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Throwable;

class SsoController extends Controller
{
    private const STATE_KEY = 'sso.state';

    private const NONCE_KEY = 'sso.nonce';

    public function __construct(private SsoClient $sso) {}

    public function redirect(): RedirectResponse
    {
        $state = SsoClient::random();
        $nonce = SsoClient::random();

        session([
            self::STATE_KEY => $state,
            self::NONCE_KEY => $nonce,
        ]);

        return redirect()->away($this->sso->authorizationUrl($state, $nonce));
    }

    public function callback(Request $request): RedirectResponse
    {
        $expectedState = $request->session()->pull(self::STATE_KEY);
        $expectedNonce = $request->session()->pull(self::NONCE_KEY);

        if (! $expectedState || ! hash_equals($expectedState, (string) $request->query('state'))) {
            return $this->fail('Sesi login tidak valid. Silakan coba lagi.');
        }

        if ($request->filled('error')) {
            return $this->fail('Login dibatalkan: '.$request->query('error_description', $request->query('error')));
        }

        $code = (string) $request->query('code');

        if ($code === '') {
            return $this->fail('Kode otorisasi tidak diterima.');
        }

        try {
            $claims = $this->sso->exchangeCode($code);
        } catch (Throwable $e) {
            Log::error('SSO callback failed', ['error' => $e->getMessage()]);

            return $this->fail('Gagal memverifikasi login SSO.');
        }

        if ($expectedNonce && ($claims['nonce'] ?? null) !== $expectedNonce) {
            return $this->fail('Nonce login tidak cocok.');
        }

        $user = $this->syncUser($claims);

        if (! $user->isAdmin()) {
            return $this->fail('Akun Anda tidak memiliki akses administrator.');
        }

        Auth::login($user, true);
        $request->session()->regenerate();

        return redirect()->intended(route('admin.news.index'));
    }

    public function logout(Request $request): RedirectResponse
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->away($this->sso->logoutUrl());
    }

    /**
     * @param  array<string, mixed>  $claims
     */
    private function syncUser(array $claims): User
    {
        $sub = (string) ($claims['sub'] ?? '');
        abort_if($sub === '', 422, 'ID token tidak berisi subjek.');

        return User::updateOrCreate(
            ['sso_sub' => $sub],
            [
                'name' => $claims['name'] ?? ($claims['nickname'] ?? 'Pengguna SSO'),
                'username' => $claims['username'] ?? null,
                'email' => $claims['email'] ?? ('sso-'.$sub.'@yayasan.local'),
                'role' => $claims['role'] ?? null,
                'roles' => $claims['roles'] ?? null,
                'unit_id' => $claims['unit_id'] ?? null,
                'is_aktif' => (bool) ($claims['is_aktif'] ?? true),
                'sso_attributes' => $claims,
                'last_sso_sync_at' => now(),
                'email_verified_at' => now(),
            ],
        );
    }

    private function fail(string $message): RedirectResponse
    {
        return redirect()->route('login')->withErrors(['sso' => $message]);
    }
}

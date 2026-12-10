<?php

namespace App\Services;

use Firebase\JWT\JWK;
use Firebase\JWT\JWT;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use RuntimeException;

class SsoClient
{
    /**
     * Public URL used in the browser and as the expected token issuer.
     */
    public function baseUrl(): string
    {
        return rtrim((string) config('services.sso.base_url'), '/');
    }

    /**
     * URL used for server-to-server calls (token, JWKS). Differs from the public
     * URL inside Docker, where the SSO host is only reachable via the host gateway.
     */
    public function internalUrl(): string
    {
        return rtrim((string) config('services.sso.internal_url'), '/');
    }

    public function authorizationUrl(string $state, string $nonce): string
    {
        return $this->baseUrl().'/oauth/authorize?'.http_build_query([
            'response_type' => 'code',
            'client_id' => config('services.sso.client_id'),
            'redirect_uri' => config('services.sso.redirect'),
            'scope' => config('services.sso.scopes'),
            'state' => $state,
            'nonce' => $nonce,
        ]);
    }

    public function logoutUrl(): string
    {
        // Ends the SSO session. We omit post_logout_redirect_uri because it must
        // exactly match a registered redirect URI; the SSO then returns to its
        // own home, which requires a fresh login for the next sign-in.
        return $this->baseUrl().'/oauth/logout';
    }

    /**
     * Exchange an authorization code for tokens and return the verified ID token claims.
     *
     * @return array<string, mixed>
     */
    public function exchangeCode(string $code): array
    {
        $response = Http::asForm()
            ->acceptJson()
            ->timeout(config('services.sso.timeout'))
            ->post($this->internalUrl().'/oauth/token', [
                'grant_type' => 'authorization_code',
                'client_id' => config('services.sso.client_id'),
                'client_secret' => config('services.sso.client_secret'),
                'redirect_uri' => config('services.sso.redirect'),
                'code' => $code,
            ]);

        if ($response->failed()) {
            throw new RuntimeException('Token exchange failed: '.$response->body());
        }

        $idToken = $response->json('id_token');

        if (! is_string($idToken) || $idToken === '') {
            throw new RuntimeException('SSO did not return an id_token.');
        }

        return $this->verifyIdToken($idToken);
    }

    /**
     * Verify signature (RS256 via JWKS) and standard claims.
     *
     * @return array<string, mixed>
     */
    public function verifyIdToken(string $idToken): array
    {
        $jwks = Cache::remember('sso:jwks', now()->addHour(), function (): array {
            $response = Http::acceptJson()
                ->timeout(config('services.sso.timeout'))
                ->get($this->internalUrl().'/.well-known/jwks.json');

            if ($response->failed()) {
                throw new RuntimeException('Unable to fetch SSO JWKS: '.$response->body());
            }

            return $response->json();
        });

        $keySet = JWK::parseKeySet($jwks);
        $header = json_decode((string) base64_decode(strtr(explode('.', $idToken)[0] ?? '', '-_', '+/'), true), true);

        // The SSO signs ID tokens without a "kid" header, so fall back to the
        // only key in the set instead of letting JWK look one up by kid.
        $key = (! empty($header['kid']) && isset($keySet[$header['kid']]))
            ? $keySet[$header['kid']]
            : reset($keySet);

        if ($key === false) {
            throw new RuntimeException('No usable signing key found in SSO JWKS.');
        }

        $claims = (array) JWT::decode($idToken, $key);

        if (($claims['iss'] ?? null) !== $this->baseUrl()) {
            throw new RuntimeException('Unexpected ID token issuer.');
        }

        $audience = $claims['aud'] ?? null;
        if (! in_array(config('services.sso.client_id'), (array) $audience, true)) {
            throw new RuntimeException('Unexpected ID token audience.');
        }

        return $claims;
    }

    public static function random(): string
    {
        return Str::random(48);
    }
}

<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Resend, Postmark, AWS, and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'mdm' => [
        'base_url' => env('MDM_BASE_URL', 'https://mdm.putraharapan.my.id'),
        'internal_url' => env('MDM_INTERNAL_URL', env('MDM_BASE_URL', 'https://mdm.putraharapan.my.id')),
        'token' => env('MDM_API_TOKEN'),
        'timeout' => (int) env('MDM_TIMEOUT', 10),
        'cache_ttl' => (int) env('MDM_CACHE_TTL', 900),
    ],

    'humas' => [
        'base_url' => env('HUMAS_BASE_URL', 'https://api-humas.putraharapan.my.id'),
        'admin_url' => env('HUMAS_ADMIN_URL', 'https://humas.putraharapan.my.id'),
        'internal_url' => env('HUMAS_INTERNAL_URL', env('HUMAS_BASE_URL', 'https://api-humas.putraharapan.my.id')),
        'timeout' => (int) env('HUMAS_TIMEOUT', 10),
        'cache_ttl' => (int) env('HUMAS_CACHE_TTL', 300),
    ],

    'sso' => [
        'base_url' => env('SSO_BASE_URL', 'http://sso.localhost:8000'),
        'internal_url' => env('SSO_INTERNAL_URL', env('SSO_BASE_URL', 'http://sso.localhost:8000')),
        'client_id' => env('SSO_CLIENT_ID'),
        'client_secret' => env('SSO_CLIENT_SECRET'),
        'redirect' => env('SSO_REDIRECT_URI', env('APP_URL').'/auth/sso/callback'),
        'scopes' => env('SSO_SCOPES', 'openid profile email mdm'),
        'timeout' => (int) env('SSO_TIMEOUT', 15),
        'post_logout_redirect' => env('SSO_POST_LOGOUT_REDIRECT', env('APP_URL')),
    ],

];

<?php

namespace App\Services;

use Illuminate\Http\RedirectResponse;
use Inertia\ExceptionResponse;
use Inertia\Inertia;

/**
 * Chooses what visitors see when a request fails. Returning null keeps the
 * response Laravel prepared, which uses the plain views in `errors/`.
 */
class ErrorPageService
{
    private const RETRY_MESSAGES = [
        419 => 'Halaman ini terlalu lama terbuka. Silakan kirim ulang.',
        429 => 'Terlalu banyak percobaan. Tunggu sebentar, lalu coba lagi.',
    ];

    public function __construct(private readonly SeoService $seo) {}

    public function render(ExceptionResponse $response): ExceptionResponse|RedirectResponse|null
    {
        $request = $response->request;
        $status = $response->statusCode();

        if ($request->expectsJson() && ! $request->inertia()) {
            return null;
        }

        // A form that fails for these reasons stays open with its answers.
        if (isset(self::RETRY_MESSAGES[$status]) && $request->inertia() && ! $request->isMethod('GET')) {
            Inertia::flash('toast', ['type' => 'error', 'message' => self::RETRY_MESSAGES[$status]]);

            return back(303);
        }

        // Server failures keep the plain view: the full page needs the
        // database, which may be the very thing that failed.
        if (! in_array($status, [403, 404], true) || ! $request->hasSession()) {
            return null;
        }

        return $response
            ->render('public/error', [
                'status' => $status,
                'head' => $this->seo->hidden($status === 403 ? 'Akses ditolak' : 'Halaman tidak ditemukan'),
            ])
            ->withSharedData();
    }
}

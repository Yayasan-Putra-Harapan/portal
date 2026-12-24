<?php

use App\Http\Controllers\Auth\SsoController;
use App\Http\Controllers\ChatController;
use App\Http\Controllers\PortalController;
use App\Http\Controllers\Public\FeedbackController;
use App\Http\Controllers\Public\SearchController;
use App\Http\Controllers\Public\SitemapController;
use App\Http\Controllers\Public\SurveyController;
use Illuminate\Support\Facades\Route;

Route::middleware('guest')->group(function () {
    Route::get('/auth/sso/redirect', [SsoController::class, 'redirect'])->name('sso.redirect');
    Route::get('/auth/sso/callback', [SsoController::class, 'callback'])->name('sso.callback');
});

Route::post('/auth/sso/logout', [SsoController::class, 'logout'])->middleware('auth')->name('sso.logout');

Route::get('/', [PortalController::class, 'home'])->name('home');

Route::get('/profil', [PortalController::class, 'profil'])->name('public.profil');
Route::get('/unit-pendidikan', [PortalController::class, 'units'])->name('public.units');
Route::get('/program', [PortalController::class, 'program'])->name('public.program');
Route::get('/berita', [PortalController::class, 'news'])->name('public.berita.index');
Route::get('/berita/{slug}', [PortalController::class, 'newsShow'])->name('public.berita.show');
Route::get('/pengumuman', [PortalController::class, 'announcements'])->name('public.pengumuman.index');
Route::get('/pengumuman/{slug}', [PortalController::class, 'announcementShow'])->name('public.pengumuman.show');
Route::get('/agenda', [PortalController::class, 'agenda'])->name('public.agenda');
Route::get('/agenda/{event}/kalender.ics', [PortalController::class, 'agendaCalendar'])
    ->whereNumber('event')
    ->name('public.agenda.calendar');
Route::get('/galeri', [PortalController::class, 'gallery'])->name('public.galeri');

Route::get('/cari', SearchController::class)
    ->middleware('throttle:60,1')
    ->name('public.search');

Route::get('/sitemap.xml', [SitemapController::class, 'sitemap'])->name('sitemap');
Route::get('/robots.txt', [SitemapController::class, 'robots'])->name('robots');

Route::get('/kontak', [PortalController::class, 'contact'])->name('public.contact');

Route::get('/masukan', [FeedbackController::class, 'show'])->name('public.feedback.show');
Route::post('/masukan', [FeedbackController::class, 'store'])
    ->middleware('throttle:10,1')
    ->name('public.feedback.store');

Route::get('/survei', [SurveyController::class, 'index'])->name('public.survey.index');
Route::get('/survei/{id}', [SurveyController::class, 'show'])->whereNumber('id')->name('public.survey.show');
Route::post('/survei/{id}/respon', [SurveyController::class, 'submit'])
    ->whereNumber('id')
    ->middleware('throttle:10,1')
    ->name('public.survey.submit');

Route::post('/chatbot', [ChatController::class, 'ask'])
    ->middleware('throttle:20,1')
    ->name('chatbot.ask');
Route::post('/chatbot/stream', [ChatController::class, 'stream'])
    ->middleware('throttle:20,1')
    ->name('chatbot.stream');
Route::post('/chatbot/{question:token}/rating', [ChatController::class, 'rate'])
    ->middleware('throttle:30,1')
    ->name('chatbot.rate');

// SSO users are trusted at first login, so no email verification step is
// required. `/dashboard` is kept only as an alias so stale links and the SSO
// redirect target still land somewhere useful.
Route::middleware('auth')->group(function () {
    Route::redirect('dashboard', '/admin');
});

require __DIR__.'/settings.php';
require __DIR__.'/admin.php';

// Runs the web middleware for unknown addresses too, so the 404 page can show
// the portal's own header, footer, and contact details.
Route::fallback(fn () => abort(404));

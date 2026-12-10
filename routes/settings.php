<?php

use App\Http\Controllers\Settings\ProfileController;
use Illuminate\Support\Facades\Route;

// Identity, credentials, and second factors are owned by the yayasan SSO, so
// this area has no password change, passkeys, two-factor, or account deletion.
Route::middleware('auth')->group(function () {
    Route::redirect('settings', '/settings/profile');

    Route::get('settings/profile', [ProfileController::class, 'edit'])->name('profile.edit');

    Route::inertia('settings/appearance', 'settings/appearance')->name('appearance.edit');
});

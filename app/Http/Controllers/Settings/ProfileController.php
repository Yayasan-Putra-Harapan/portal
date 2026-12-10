<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /**
     * Show the signed-in user's profile.
     *
     * The page is read-only: name, email, and roles are owned by the yayasan
     * SSO and overwritten on every login (see SsoController::syncUser), so
     * there is nothing the portal could meaningfully persist here.
     */
    public function edit(): Response
    {
        return Inertia::render('settings/profile');
    }
}

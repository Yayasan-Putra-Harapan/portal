<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ContactSetting;
use App\Models\EducationUnit;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ContactSettingController extends Controller
{
    public function edit(): Response
    {
        $contact = ContactSetting::current();

        return Inertia::render('admin/profil/kontak', [
            'contact' => $contact->toContent(),
            'unitContacts' => array_map(fn (array $unit): array => [
                'slug' => $unit['slug'],
                'level' => $unit['level'],
                'name' => $unit['name'],
                'address' => $unit['address'],
                'phone' => $unit['phone'],
                'email' => $unit['email'],
            ], EducationUnit::forPortal()),
            'updated_at' => $contact->updated_at?->toIso8601String(),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'office' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:100'],
            'ppdb_phone' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:150'],
            'hours' => ['required', 'string', 'max:150'],
            'region' => ['required', 'string', 'max:150'],
            'map_query' => ['required', 'string', 'max:255'],
            'map_note' => ['nullable', 'string', 'max:255'],
            'ppdb_url' => ['required', 'url', 'max:255'],
        ]);

        $contact = ContactSetting::query()->oldest('id')->first() ?? new ContactSetting;
        $contact->fill($data)->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Kontak yayasan diperbarui.']);

        return to_route('admin.profil.kontak.edit');
    }
}

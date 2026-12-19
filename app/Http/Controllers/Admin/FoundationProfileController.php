<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\FoundationProfile;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class FoundationProfileController extends Controller
{
    /**
     * Tabs available in the editor; mirrored by the React page.
     *
     * @var list<string>
     */
    private const TABS = ['pembuka', 'visi-misi', 'nilai', 'pengurus', 'fasilitas'];

    public function edit(Request $request): Response
    {
        $profile = FoundationProfile::current();

        return Inertia::render('admin/profil/tentang', [
            'profile' => $profile->toContent(),
            'updated_at' => $profile->updated_at?->toIso8601String(),
            'tab' => $this->tab($request->query('tab')),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'heading' => ['required', 'string', 'max:150'],
            'intro_paragraphs' => ['required', 'array', 'min:1', 'max:8'],
            'intro_paragraphs.*' => ['required', 'string', 'max:2000'],
            'vision' => ['required', 'string', 'max:600'],
            'missions' => ['required', 'array', 'min:1', 'max:10'],
            'missions.*' => ['required', 'string', 'max:500'],
            'values' => ['required', 'array', 'min:1', 'max:8'],
            'values.*.title' => ['required', 'string', 'max:80'],
            'values.*.description' => ['required', 'string', 'max:400'],
            'board_members' => ['required', 'array', 'min:1', 'max:20'],
            'board_members.*.name' => ['required', 'string', 'max:150'],
            'board_members.*.role' => ['required', 'string', 'max:150'],
            'facilities_intro' => ['nullable', 'string', 'max:600'],
            'facilities' => ['required', 'array', 'min:1', 'max:20'],
            'facilities.*' => ['required', 'string', 'max:200'],
        ]);

        $profile = FoundationProfile::query()->oldest('id')->first() ?? new FoundationProfile;

        $profile->fill([
            'heading' => $data['heading'],
            'intro_paragraphs' => array_values($data['intro_paragraphs']),
            'vision' => $data['vision'],
            'missions' => array_values($data['missions']),
            'values' => array_values(array_map(fn (array $value): array => [
                'title' => $value['title'],
                'description' => $value['description'],
            ], $data['values'])),
            'board_members' => array_values(array_map(fn (array $member): array => [
                'name' => $member['name'],
                'role' => $member['role'],
            ], $data['board_members'])),
            'facilities_intro' => $data['facilities_intro'] ?? null,
            'facilities' => array_values($data['facilities']),
        ])->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Halaman Tentang Yayasan diperbarui.']);

        return to_route('admin.profil.tentang.edit', ['tab' => $this->tab($request->query('tab'))]);
    }

    private function tab(mixed $value): string
    {
        return is_string($value) && in_array($value, self::TABS, true) ? $value : 'pembuka';
    }
}

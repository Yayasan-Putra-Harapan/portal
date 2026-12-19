<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\EducationUnit;
use App\Services\CoverImageService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class EducationUnitController extends Controller
{
    public function __construct(private readonly CoverImageService $images) {}

    public function edit(Request $request): Response
    {
        $units = EducationUnit::adminRows();
        $records = EducationUnit::query()->get();

        return Inertia::render('admin/profil/jenjang', [
            'units' => $units,
            'tab' => $this->resolveTab($request->query('tab'), $units),
            'updated_at' => $records->max('updated_at')?->toIso8601String(),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $rules = [
            'units' => ['required', 'array', 'min:1'],
            'units.*.id' => ['nullable', 'integer'],
            'units.*.level' => ['required', 'string', 'max:50'],
            'units.*.name' => ['required', 'string', 'max:150'],
            'units.*.ages' => ['required', 'string', 'max:100'],
            'units.*.tagline' => ['required', 'string', 'max:200'],
            'units.*.description' => ['required', 'string', 'max:2000'],
            'units.*.programs' => ['required', 'array', 'min:1', 'max:12'],
            'units.*.programs.*' => ['required', 'string', 'max:150'],
            'units.*.address' => ['nullable', 'string', 'max:255'],
            'units.*.phone' => ['nullable', 'string', 'max:100'],
            'units.*.email' => ['nullable', 'email', 'max:150'],
            'units.*.website' => ['nullable', 'url', 'max:255'],
            'units.*.photo_alt' => ['nullable', 'string', 'max:255'],
            'units.*.caption' => ['nullable', 'string', 'max:255'],
            'units.*.photo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096', 'dimensions:min_width=400,min_height=300'],
            'units.*.remove_photo' => ['nullable', 'boolean'],
        ];

        foreach ((array) $request->input('units', []) as $index => $unit) {
            $ignoreId = is_array($unit) && isset($unit['id']) && is_numeric($unit['id'])
                ? (int) $unit['id']
                : 0;

            $rules["units.{$index}.slug"] = [
                'required',
                'string',
                'max:100',
                'alpha_dash',
                'distinct',
                Rule::unique('education_units', 'slug')->ignore($ignoreId),
            ];
        }

        $data = $request->validate($rules);

        foreach ($data['units'] as $index => $row) {
            $record = isset($row['id'])
                ? EducationUnit::query()->find((int) $row['id'])
                : null;
            $record ??= EducationUnit::query()->firstOrNew(['slug' => $row['slug']]);
            $isNew = ! $record->exists;
            $oldPhoto = $record->photo_path;

            $record->fill([
                'slug' => $row['slug'],
                'level' => $row['level'],
                'name' => $row['name'],
                'ages' => $row['ages'],
                'tagline' => $row['tagline'],
                'description' => $row['description'],
                'programs' => array_values($row['programs']),
                'address' => $row['address'] ?? null,
                'phone' => $row['phone'] ?? null,
                'email' => $row['email'] ?? null,
                'website' => $row['website'] ?? null,
                'photo_alt' => $row['photo_alt'] ?? null,
                'caption' => $row['caption'] ?? null,
            ]);

            if ($isNew) {
                $record->sort_order = $index + 1;
            }

            $record->save();

            $photo = $request->file("units.{$index}.photo");
            $remove = filter_var($row['remove_photo'] ?? false, FILTER_VALIDATE_BOOLEAN);

            if ($photo !== null) {
                $this->deleteStoredPhoto($oldPhoto);
                $record->update(['photo_path' => $this->images->store($photo, 'units')]);
            } elseif ($remove) {
                $this->deleteStoredPhoto($oldPhoto);
                $record->update(['photo_path' => null]);
            }
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Jenjang pendidikan diperbarui.']);

        return to_route('admin.profil.jenjang.edit', [
            'tab' => $this->resolveTab($request->query('tab'), $data['units']),
        ]);
    }

    /**
     * @param  array<int, array<string, mixed>>  $units
     */
    private function resolveTab(mixed $tab, array $units): string
    {
        $slugs = array_column($units, 'slug');

        return is_string($tab) && in_array($tab, $slugs, true) ? $tab : ($slugs[0] ?? 'paud');
    }

    private function deleteStoredPhoto(?string $path): void
    {
        if ($path !== null && ! str_starts_with($path, '/')) {
            $this->images->delete($path);
        }
    }
}

<?php

namespace App\Http\Controllers\Admin;

use App\Models\ProfilePage;

/**
 * @extends ContentResourceController<ProfilePage>
 */
class ProfileController extends ContentResourceController
{
    protected function model(): string
    {
        return ProfilePage::class;
    }

    protected function viewDir(): string
    {
        return 'profile';
    }

    protected function routeName(): string
    {
        return 'admin.profile';
    }

    protected function label(): string
    {
        return 'Profil';
    }

    /**
     * @return array<string, mixed>
     */
    protected function extraRules(): array
    {
        return [
            'section' => ['required', 'string', 'max:100'],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:9999'],
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    protected function extraAttributes(array $data): array
    {
        return [
            'section' => $data['section'],
            'sort_order' => (int) ($data['sort_order'] ?? 0),
        ];
    }

    protected function extraRow($model): array
    {
        return [
            'section' => $model->getAttribute('section'),
            'sort_order' => $model->getAttribute('sort_order'),
        ];
    }

    protected function extraDefaults(): array
    {
        return ['section' => '', 'sort_order' => 0];
    }
}

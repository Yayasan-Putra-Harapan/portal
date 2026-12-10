<?php

namespace App\Http\Controllers\Admin;

use App\Models\Announcement;

/**
 * @extends ContentResourceController<Announcement>
 */
class AnnouncementController extends ContentResourceController
{
    protected function model(): string
    {
        return Announcement::class;
    }

    protected function viewDir(): string
    {
        return 'announcements';
    }

    protected function routeName(): string
    {
        return 'admin.announcements';
    }

    protected function label(): string
    {
        return 'Pengumuman';
    }

    /**
     * @return array<string, mixed>
     */
    protected function extraRules(): array
    {
        return [
            'unit' => ['nullable', 'string', 'max:100'],
            'is_pinned' => ['required', 'boolean'],
            'expires_at' => ['nullable', 'date'],
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    protected function extraAttributes(array $data): array
    {
        return [
            'unit' => $data['unit'] ?? null,
            'is_pinned' => (bool) $data['is_pinned'],
            'expires_at' => $data['expires_at'] ?? null,
        ];
    }

    protected function extraRow($model): array
    {
        return [
            'unit' => $model->getAttribute('unit'),
            'is_pinned' => $model->getAttribute('is_pinned'),
            'expires_at' => $model->getAttribute('expires_at')?->toIso8601String(),
        ];
    }

    protected function extraDefaults(): array
    {
        return ['unit' => '', 'is_pinned' => false, 'expires_at' => null];
    }
}

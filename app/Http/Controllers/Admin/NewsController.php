<?php

namespace App\Http\Controllers\Admin;

use App\Models\News;

/**
 * @extends ContentResourceController<News>
 */
class NewsController extends ContentResourceController
{
    protected function model(): string
    {
        return News::class;
    }

    protected function viewDir(): string
    {
        return 'news';
    }

    protected function routeName(): string
    {
        return 'admin.news';
    }

    protected function label(): string
    {
        return 'Berita';
    }

    protected function hasCover(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    protected function extraRules(): array
    {
        return [
            'unit' => ['nullable', 'string', 'max:100'],
            'is_pinned' => ['required', 'boolean'],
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
        ];
    }

    protected function extraRow($model): array
    {
        return [
            'unit' => $model->getAttribute('unit'),
            'is_pinned' => $model->getAttribute('is_pinned'),
            'cover_url' => $model->getAttribute('cover_url'),
        ];
    }

    protected function extraDefaults(): array
    {
        return ['unit' => '', 'is_pinned' => false];
    }
}

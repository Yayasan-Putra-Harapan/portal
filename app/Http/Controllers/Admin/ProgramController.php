<?php

namespace App\Http\Controllers\Admin;

use App\Models\Program;
use Illuminate\Validation\Rule;

/**
 * @extends ContentResourceController<Program>
 */
class ProgramController extends ContentResourceController
{
    protected function model(): string
    {
        return Program::class;
    }

    protected function viewDir(): string
    {
        return 'programs';
    }

    protected function routeName(): string
    {
        return 'admin.programs';
    }

    protected function label(): string
    {
        return 'Program';
    }

    /**
     * @return array<string, mixed>
     */
    protected function extraRules(): array
    {
        return [
            'unit' => ['nullable', 'string', 'max:100'],
            'level' => ['nullable', Rule::in(['paud', 'sd', 'smp', 'sma', 'yayasan'])],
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
            'unit' => $data['unit'] ?? null,
            'level' => $data['level'] ?? null,
            'sort_order' => (int) ($data['sort_order'] ?? 0),
        ];
    }

    protected function extraRow($model): array
    {
        return [
            'unit' => $model->getAttribute('unit'),
            'level' => $model->getAttribute('level'),
            'sort_order' => $model->getAttribute('sort_order'),
        ];
    }

    protected function extraDefaults(): array
    {
        return ['unit' => '', 'level' => null, 'sort_order' => 0];
    }
}

<?php

namespace App\Http\Controllers\Admin;

use App\Models\EducationUnit;
use App\Models\Program;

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
            'unit' => $this->normalizeUnit($data['unit'] ?? null),
            'sort_order' => (int) ($data['sort_order'] ?? 0),
        ];
    }

    /**
     * Keep only the official jenjang labels, in canonical order.
     */
    private function normalizeUnit(mixed $value): ?string
    {
        $allowed = collect(EducationUnit::forPortal())
            ->pluck('level')
            ->push('Yayasan')
            ->unique()
            ->values();

        $selected = collect(explode('·', (string) $value))
            ->map(fn (string $label): string => trim($label))
            ->filter();

        $normalized = $allowed->filter(
            fn (string $level): bool => $selected->contains($level),
        );

        return $normalized->isEmpty() ? null : $normalized->implode(' · ');
    }

    protected function extraRow($model): array
    {
        return [
            'unit' => $model->getAttribute('unit'),
            'sort_order' => $model->getAttribute('sort_order'),
        ];
    }

    protected function extraDefaults(): array
    {
        return ['unit' => '', 'sort_order' => 0];
    }
}

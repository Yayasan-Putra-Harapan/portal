<?php

namespace App\Http\Controllers\Admin;

use App\Models\AgendaEvent;

/**
 * @extends ContentResourceController<AgendaEvent>
 */
class AgendaController extends ContentResourceController
{
    protected function model(): string
    {
        return AgendaEvent::class;
    }

    protected function viewDir(): string
    {
        return 'agenda';
    }

    protected function routeName(): string
    {
        return 'admin.agenda';
    }

    protected function label(): string
    {
        return 'Agenda';
    }

    /**
     * @return array<string, mixed>
     */
    protected function extraRules(): array
    {
        return [
            'unit' => ['nullable', 'string', 'max:100'],
            'event_starts_at' => ['required', 'date'],
            'event_ends_at' => ['nullable', 'date', 'after_or_equal:event_starts_at'],
            'event_location' => ['nullable', 'string', 'max:255'],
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
            'event_starts_at' => $data['event_starts_at'],
            'event_ends_at' => $data['event_ends_at'] ?? null,
            'event_location' => $data['event_location'] ?? null,
        ];
    }

    protected function extraRow($model): array
    {
        return [
            'unit' => $model->getAttribute('unit'),
            'event_starts_at' => $model->getAttribute('event_starts_at')?->toIso8601String(),
            'event_ends_at' => $model->getAttribute('event_ends_at')?->toIso8601String(),
            'event_location' => $model->getAttribute('event_location'),
        ];
    }

    protected function extraDefaults(): array
    {
        return ['unit' => '', 'event_starts_at' => null, 'event_ends_at' => null, 'event_location' => ''];
    }
}

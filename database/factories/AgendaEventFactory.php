<?php

namespace Database\Factories;

use App\Models\AgendaEvent;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<AgendaEvent>
 */
class AgendaEventFactory extends Factory
{
    protected $model = AgendaEvent::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $startsAt = fake()->dateTimeBetween('+1 day', '+2 months');

        return [
            'title' => fake()->sentence(3),
            'slug' => fn (array $attributes): string => Str::slug($attributes['title']).'-'.fake()->unique()->numberBetween(1, 9999),
            'excerpt' => fake()->sentence(12),
            'unit' => fake()->randomElement(['Yayasan', 'PAUD', 'SD', 'SMP', 'SMA']),
            'body' => '<p>'.fake()->paragraph().'</p>',
            'event_starts_at' => $startsAt,
            'event_ends_at' => null,
            'event_location' => fake()->randomElement(['Aula', 'Lapangan', 'Asrama', 'Daring']),
            'is_published' => true,
            'published_at' => now(),
            'indexing_status' => 'pending',
            'last_indexed_at' => null,
        ];
    }
}

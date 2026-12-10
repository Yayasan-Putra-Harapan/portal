<?php

namespace Database\Factories;

use App\Models\Program;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Program>
 */
class ProgramFactory extends Factory
{
    protected $model = Program::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'title' => fake()->sentence(3),
            'slug' => fn (array $attributes): string => Str::slug($attributes['title']).'-'.fake()->unique()->numberBetween(1, 9999),
            'excerpt' => fake()->sentence(12),
            'unit' => fake()->randomElement(['Yayasan', 'PAUD', 'SD', 'SMP', 'SMA']),
            'level' => fake()->randomElement(['paud', 'sd', 'smp', 'sma', 'yayasan']),
            'body' => '<p>'.fake()->paragraph().'</p>',
            'is_published' => true,
            'published_at' => now(),
            'sort_order' => 0,
            'indexing_status' => 'pending',
            'last_indexed_at' => null,
        ];
    }
}

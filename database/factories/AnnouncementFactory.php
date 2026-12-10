<?php

namespace Database\Factories;

use App\Models\Announcement;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Announcement>
 */
class AnnouncementFactory extends Factory
{
    protected $model = Announcement::class;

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
            'body' => '<p>'.fake()->paragraph().'</p>',
            'is_published' => true,
            'is_pinned' => false,
            'published_at' => now(),
            'expires_at' => null,
            'indexing_status' => 'pending',
            'last_indexed_at' => null,
        ];
    }
}

<?php

namespace Database\Factories;

use App\Models\News;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<News>
 */
class NewsFactory extends Factory
{
    protected $model = News::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'title' => fake()->sentence(3),
            'slug' => fn (array $attributes): string => Str::slug($attributes['title']).'-'.fake()->unique()->numberBetween(1, 9999),
            'excerpt' => fake()->sentence(12),
            'cover_path' => null,
            'cover_alt' => fake()->sentence(4),
            'unit' => fake()->randomElement(['Yayasan', 'PAUD', 'SD', 'SMP', 'SMA']),
            'body' => '<p>'.fake()->paragraph().'</p>',
            'is_published' => true,
            'is_pinned' => false,
            'published_at' => now(),
            'indexing_status' => 'pending',
            'last_indexed_at' => null,
        ];
    }
}

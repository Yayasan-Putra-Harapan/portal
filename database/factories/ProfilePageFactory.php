<?php

namespace Database\Factories;

use App\Models\ProfilePage;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<ProfilePage>
 */
class ProfilePageFactory extends Factory
{
    protected $model = ProfilePage::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'title' => fake()->sentence(3),
            'slug' => fn (array $attributes): string => Str::slug($attributes['title']).'-'.fake()->unique()->numberBetween(1, 9999),
            'section' => fake()->randomElement(['sejarah', 'visi-misi', 'sambutan', 'struktur']),
            'excerpt' => fake()->sentence(12),
            'body' => '<p>'.fake()->paragraph().'</p>',
            'is_published' => true,
            'published_at' => now(),
            'sort_order' => 0,
            'indexing_status' => 'pending',
            'last_indexed_at' => null,
        ];
    }
}

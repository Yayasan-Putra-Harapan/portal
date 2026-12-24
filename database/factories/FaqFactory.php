<?php

namespace Database\Factories;

use App\Models\Faq;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Faq>
 */
class FaqFactory extends Factory
{
    protected $model = Faq::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'title' => rtrim(fake()->sentence(5), '.').'?',
            'slug' => fn (array $attributes): string => Str::slug($attributes['title']).'-'.fake()->unique()->numberBetween(1, 9999),
            'excerpt' => null,
            'body' => '<p>'.fake()->paragraph().'</p>',
            'is_published' => true,
            'published_at' => now(),
            'indexing_status' => 'pending',
            'last_indexed_at' => null,
        ];
    }
}

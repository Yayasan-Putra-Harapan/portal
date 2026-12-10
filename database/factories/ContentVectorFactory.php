<?php

namespace Database\Factories;

use App\Models\ContentVector;
use App\Models\News;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ContentVector>
 */
class ContentVectorFactory extends Factory
{
    protected $model = ContentVector::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $news = News::factory();

        return [
            'content_type' => (new News)->getMorphClass(),
            'content_id' => $news,
            'deterministic_key' => fn (array $attributes): string => 'news_'.$attributes['content_id'].'_chunk_0',
            'qdrant_point_id' => fake()->uuid(),
            'chunk_index' => 0,
            'chunk_text' => fake()->paragraph(),
            'token_count' => fake()->numberBetween(20, 150),
        ];
    }
}

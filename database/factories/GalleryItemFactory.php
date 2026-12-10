<?php

namespace Database\Factories;

use App\Models\GalleryItem;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<GalleryItem>
 */
class GalleryItemFactory extends Factory
{
    protected $model = GalleryItem::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'type' => 'image',
            'title' => fake()->sentence(3),
            'caption' => fake()->sentence(6),
            'image_path' => null,
            'youtube_id' => null,
            'is_published' => true,
            'sort_order' => 0,
        ];
    }

    public function video(string $youtubeId = 'dQw4w9WgXcQ'): static
    {
        return $this->state(fn (): array => [
            'type' => 'video',
            'image_path' => null,
            'youtube_id' => $youtubeId,
        ]);
    }
}

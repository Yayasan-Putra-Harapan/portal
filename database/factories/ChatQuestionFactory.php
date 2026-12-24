<?php

namespace Database\Factories;

use App\Models\ChatQuestion;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ChatQuestion>
 */
class ChatQuestionFactory extends Factory
{
    protected $model = ChatQuestion::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'question' => rtrim(fake()->unique()->sentence(6), '.').'?',
            'question_hash' => fn (array $attributes): string => ChatQuestion::hashFor($attributes['question']),
            'answer' => fake()->sentence(),
            'is_answered' => true,
            'rating' => null,
            'resolved_at' => null,
        ];
    }

    public function unanswered(): static
    {
        return $this->state(['is_answered' => false]);
    }
}

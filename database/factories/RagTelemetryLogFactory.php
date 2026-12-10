<?php

namespace Database\Factories;

use App\Models\RagTelemetryLog;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<RagTelemetryLog>
 */
class RagTelemetryLogFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'operation_type' => fake()->randomElement(['indexing_create', 'indexing_update', 'indexing_delete', 'chat_query']),
            'reference_id' => null,
            'chunk_size_config' => 500,
            'top_k_config' => 3,
            'preprocess_ms' => fake()->randomFloat(2, 1, 50),
            'embedding_ms' => fake()->randomFloat(2, 100, 800),
            'vector_db_ms' => fake()->randomFloat(2, 5, 100),
            'llm_generation_ms' => null,
            'total_latency_ms' => fake()->randomFloat(2, 150, 1000),
            'retrieved_keys' => null,
        ];
    }
}

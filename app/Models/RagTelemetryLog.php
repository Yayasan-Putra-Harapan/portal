<?php

namespace App\Models;

use Database\Factories\RagTelemetryLogFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $operation_type
 * @property string|null $reference_id
 * @property int $chunk_size_config
 * @property int|null $top_k_config
 * @property float|null $queue_wait_ms
 * @property float|null $preprocess_ms
 * @property float|null $embedding_ms
 * @property float|null $vector_db_ms
 * @property float|null $llm_generation_ms
 * @property float $total_latency_ms
 * @property array<int, string>|null $retrieved_keys
 * @property Carbon $created_at
 */
#[Fillable(['operation_type', 'reference_id', 'chunk_size_config', 'top_k_config', 'queue_wait_ms', 'preprocess_ms', 'embedding_ms', 'vector_db_ms', 'llm_generation_ms', 'total_latency_ms', 'retrieved_keys'])]
class RagTelemetryLog extends Model
{
    public const UPDATED_AT = null;

    /** @use HasFactory<RagTelemetryLogFactory> */
    use HasFactory;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'top_k_config' => 'integer',
            'queue_wait_ms' => 'float',
            'preprocess_ms' => 'float',
            'embedding_ms' => 'float',
            'vector_db_ms' => 'float',
            'llm_generation_ms' => 'float',
            'total_latency_ms' => 'float',
            'retrieved_keys' => 'array',
        ];
    }
}

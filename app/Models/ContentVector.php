<?php

namespace App\Models;

use Database\Factories\ContentVectorFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\MorphTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $content_type
 * @property int $content_id
 * @property string $deterministic_key
 * @property string $qdrant_point_id
 * @property int $chunk_index
 * @property string $chunk_text
 * @property int $token_count
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['content_type', 'content_id', 'deterministic_key', 'qdrant_point_id', 'chunk_index', 'chunk_text', 'token_count'])]
class ContentVector extends Model
{
    /** @use HasFactory<ContentVectorFactory> */
    use HasFactory;

    /**
     * @return MorphTo<Model, $this>
     */
    public function content(): MorphTo
    {
        return $this->morphTo();
    }
}

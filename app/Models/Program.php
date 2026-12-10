<?php

namespace App\Models;

use App\ContentType;
use App\IndexingStatus;
use App\Models\Concerns\HasIndexableContent;
use App\Models\Concerns\IndexableContent;
use Database\Factories\ProgramFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $title
 * @property string $slug
 * @property string|null $excerpt
 * @property string|null $unit
 * @property string|null $level
 * @property string $body
 * @property bool $is_published
 * @property Carbon|null $published_at
 * @property int $sort_order
 * @property IndexingStatus $indexing_status
 * @property Carbon|null $last_indexed_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'title',
    'slug',
    'excerpt',
    'unit',
    'level',
    'body',
    'is_published',
    'published_at',
    'sort_order',
    'indexing_status',
    'last_indexed_at',
])]
class Program extends Model implements IndexableContent
{
    /** @use HasFactory<ProgramFactory> */
    use HasFactory;

    use HasIndexableContent;

    protected $table = 'programs';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'indexing_status' => IndexingStatus::class,
            'is_published' => 'boolean',
            'published_at' => 'datetime',
            'sort_order' => 'integer',
            'last_indexed_at' => 'datetime',
        ];
    }

    public function ragCategory(): string
    {
        return ContentType::Program->value;
    }

    public function ragTitle(): string
    {
        return $this->title;
    }

    public function ragBody(): string
    {
        return $this->body;
    }

    public function contentLabel(): string
    {
        return ContentType::Program->label();
    }
}

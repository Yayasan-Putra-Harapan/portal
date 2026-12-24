<?php

namespace App\Models;

use App\ContentType;
use App\IndexingStatus;
use App\Models\Concerns\HasIndexableContent;
use App\Models\Concerns\IndexableContent;
use Database\Factories\NewsFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;

/**
 * @property int $id
 * @property string $title
 * @property string $slug
 * @property string|null $excerpt
 * @property string|null $cover_path
 * @property string|null $cover_alt
 * @property string|null $unit
 * @property list<string>|null $unit_codes
 * @property string $body
 * @property bool $is_published
 * @property bool $is_pinned
 * @property Carbon|null $published_at
 * @property IndexingStatus $indexing_status
 * @property Carbon|null $last_indexed_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read string|null $cover_url
 */
#[Fillable([
    'title',
    'slug',
    'excerpt',
    'cover_path',
    'cover_alt',
    'unit',
    'unit_codes',
    'body',
    'is_published',
    'is_pinned',
    'published_at',
    'indexing_status',
    'last_indexed_at',
])]
class News extends Model implements IndexableContent
{
    /** @use HasFactory<NewsFactory> */
    use HasFactory;

    use HasIndexableContent;

    protected $table = 'news';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'unit_codes' => 'array',
            'indexing_status' => IndexingStatus::class,
            'is_published' => 'boolean',
            'is_pinned' => 'boolean',
            'published_at' => 'datetime',
            'last_indexed_at' => 'datetime',
        ];
    }

    /**
     * @return Attribute<string|null, never>
     */
    protected function coverUrl(): Attribute
    {
        return Attribute::get(
            fn (): ?string => match (true) {
                $this->cover_path === null => null,
                str_starts_with($this->cover_path, '/') => $this->cover_path,
                str_starts_with($this->cover_path, 'http') => $this->cover_path,
                default => Storage::disk('public')->url($this->cover_path),
            },
        );
    }

    public function ragCategory(): string
    {
        return ContentType::News->value;
    }

    public function ragTitle(): string
    {
        return $this->title;
    }

    public function ragBody(): string
    {
        $date = $this->published_at !== null
            ? 'Tanggal terbit: '.$this->published_at->settings(['locale' => 'id'])->translatedFormat('d F Y')
            : null;

        return implode("\n", array_filter([$this->body, $date]));
    }

    public function contentLabel(): string
    {
        return ContentType::News->label();
    }
}

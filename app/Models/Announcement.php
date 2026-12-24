<?php

namespace App\Models;

use App\ContentType;
use App\IndexingStatus;
use App\Models\Concerns\HasIndexableContent;
use App\Models\Concerns\IndexableContent;
use Database\Factories\AnnouncementFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $title
 * @property string $slug
 * @property string|null $excerpt
 * @property string|null $unit
 * @property list<string>|null $unit_codes
 * @property string $body
 * @property bool $is_published
 * @property bool $is_pinned
 * @property Carbon|null $published_at
 * @property Carbon|null $expires_at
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
    'unit_codes',
    'body',
    'is_published',
    'is_pinned',
    'published_at',
    'expires_at',
    'indexing_status',
    'last_indexed_at',
])]
class Announcement extends Model implements IndexableContent
{
    /** @use HasFactory<AnnouncementFactory> */
    use HasFactory;

    use HasIndexableContent;

    protected $table = 'announcements';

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
            'expires_at' => 'datetime',
            'last_indexed_at' => 'datetime',
        ];
    }

    /**
     * @param  Builder<Announcement>  $query
     * @return Builder<Announcement>
     */
    #[Scope]
    protected function notExpired(Builder $query): Builder
    {
        return $query->where(
            fn (Builder $query) => $query->whereNull('expires_at')->orWhere('expires_at', '>', now()),
        );
    }

    public function ragCategory(): string
    {
        return ContentType::Announcement->value;
    }

    public function ragTitle(): string
    {
        return $this->title;
    }

    public function ragBody(): string
    {
        $date = $this->published_at !== null
            ? 'Tanggal pengumuman: '.$this->published_at->settings(['locale' => 'id'])->translatedFormat('d F Y')
            : null;

        return implode("\n", array_filter([$this->body, $date]));
    }

    public function contentLabel(): string
    {
        return ContentType::Announcement->label();
    }
}

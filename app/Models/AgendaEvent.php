<?php

namespace App\Models;

use App\ContentType;
use App\IndexingStatus;
use App\Models\Concerns\HasIndexableContent;
use App\Models\Concerns\IndexableContent;
use Carbon\CarbonInterface;
use Database\Factories\AgendaEventFactory;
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
 * @property list<string>|null $unit_codes
 * @property string $body
 * @property Carbon $event_starts_at
 * @property Carbon|null $event_ends_at
 * @property string|null $event_location
 * @property bool $is_published
 * @property Carbon|null $published_at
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
    'event_starts_at',
    'event_ends_at',
    'event_location',
    'is_published',
    'published_at',
    'indexing_status',
    'last_indexed_at',
])]
class AgendaEvent extends Model implements IndexableContent
{
    /** @use HasFactory<AgendaEventFactory> */
    use HasFactory;

    use HasIndexableContent;

    protected $table = 'agenda_events';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'unit_codes' => 'array',
            'indexing_status' => IndexingStatus::class,
            'is_published' => 'boolean',
            'event_starts_at' => 'datetime',
            'event_ends_at' => 'datetime',
            'published_at' => 'datetime',
            'last_indexed_at' => 'datetime',
        ];
    }

    public function ragCategory(): string
    {
        return ContentType::Agenda->value;
    }

    public function ragTitle(): string
    {
        return $this->title;
    }

    public function ragBody(): string
    {
        $format = fn (CarbonInterface $date): string => $date->locale('id')->translatedFormat('l, d F Y, H.i');

        $schedule = 'Jadwal: '.$format($this->event_starts_at).' WIB';

        if ($this->event_ends_at !== null) {
            $schedule .= ' sampai '.$format($this->event_ends_at).' WIB';
        }

        $location = $this->event_location !== null ? "Lokasi: {$this->event_location}" : null;

        return implode("\n", array_filter([$this->body, $schedule, $location]));
    }

    public function contentLabel(): string
    {
        return ContentType::Agenda->label();
    }
}

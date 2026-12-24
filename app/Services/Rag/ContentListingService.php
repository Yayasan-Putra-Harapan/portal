<?php

namespace App\Services\Rag;

use App\ContentType;
use App\Models\AgendaEvent;
use App\Models\Announcement;
use App\Models\Concerns\IndexableContent;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

/**
 * Answers "what is there?" questions ("agenda apa saja yang akan datang?").
 *
 * Vector similarity finds one matching passage but cannot enumerate records or
 * sort them by date, so these questions read the published records directly.
 */
class ContentListingService
{
    private const LIMIT = 8;

    private const TYPE_WORDS = [
        'agenda' => ContentType::Agenda,
        'acara' => ContentType::Agenda,
        'kegiatan' => ContentType::Agenda,
        'berita' => ContentType::News,
        'kabar' => ContentType::News,
        'pengumuman' => ContentType::Announcement,
        'program' => ContentType::Program,
    ];

    private const LISTING_PATTERN = '/\b(apa (saja|aja)|apa yang ada|daftar|semua|seluruh|sebutkan|terbaru|terkini|terakhir|terdekat|mendatang|akan datang|(bulan|minggu|pekan) (ini|depan))\b/u';

    public function __construct(private TextChunkerService $chunker) {}

    /**
     * Records shaped like Qdrant hits, or an empty list for other questions.
     *
     * @return array<int, array{score: float, payload: array{deterministic_key: string, chunk_text: string}}>
     */
    public function hitsFor(string $question): array
    {
        $type = $this->requestedType($question);

        if ($type === null) {
            return [];
        }

        return $this->query($type)
            ->limit(self::LIMIT)
            ->get()
            ->map(fn (Model&IndexableContent $record): array => [
                'score' => 1.0,
                'payload' => [
                    'deterministic_key' => "{$type->value}_{$record->getKey()}_chunk_0",
                    'chunk_text' => Str::limit($this->chunker->preprocess(
                        $record->ragTitle(),
                        $record->contentLabel(),
                        $record->ragBody(),
                    ), 600),
                ],
            ])
            ->all();
    }

    private function requestedType(string $question): ?ContentType
    {
        $normalized = Str::of($question)->lower()->squish()->toString();

        if (preg_match(self::LISTING_PATTERN, $normalized) !== 1) {
            return null;
        }

        foreach (self::TYPE_WORDS as $word => $type) {
            if (preg_match("/\\b{$word}\\b/u", $normalized) === 1) {
                return $type;
            }
        }

        return null;
    }

    /**
     * @return Builder<covariant Model&IndexableContent>
     */
    private function query(ContentType $type): Builder
    {
        return match ($type) {
            // Event times are stored as local (WIB) wall-clock time.
            ContentType::Agenda => AgendaEvent::query()->published()
                ->where('event_starts_at', '>=', now('Asia/Jakarta')->toDateString())
                ->orderBy('event_starts_at'),
            ContentType::Announcement => Announcement::query()->published()
                ->where(fn (Builder $query) => $query->whereNull('expires_at')->orWhere('expires_at', '>', now()))
                ->latest('published_at'),
            ContentType::Program => $type->model()::query()->published()->orderBy('id'),
            default => $type->model()::query()->published()->latest('published_at'),
        };
    }
}

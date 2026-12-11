<?php

namespace App\Http\Controllers\Admin;

use App\ContentType;
use App\Http\Controllers\Controller;
use App\IndexingStatus;
use App\Models\AgendaEvent;
use App\Models\Concerns\IndexableContent;
use App\Models\GalleryItem;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(): Response
    {
        $types = [
            ContentType::News,
            ContentType::Announcement,
            ContentType::Agenda,
            ContentType::Program,
            ContentType::Profile,
        ];

        $counts = array_map(fn (ContentType $type): array => [
            'type' => $type->value,
            'label' => $type->label(),
            'total' => $type->model()::query()->count(),
            'published' => $type->model()::query()->where('is_published', true)->count(),
            'drafts' => $type->model()::query()->where('is_published', false)->count(),
        ], $types);

        $published = array_sum(array_column($counts, 'published'));
        $drafts = array_sum(array_column($counts, 'drafts'));

        return Inertia::render('admin/dashboard', [
            'counts' => $counts,
            'galleryCount' => GalleryItem::query()->count(),
            'totals' => [
                'entries' => array_sum(array_column($counts, 'total')) + GalleryItem::query()->count(),
                'published' => $published,
                'drafts' => $drafts,
                'indexed' => $this->indexedCount($types),
            ],
            'recent' => $this->recent($types),
            'upcoming' => $this->upcoming(),
        ]);
    }

    /**
     * @param  array<int, ContentType>  $types
     */
    private function indexedCount(array $types): int
    {
        return array_sum(array_map(
            fn (ContentType $type): int => $type->model()::query()
                ->where('indexing_status', IndexingStatus::Indexed->value)
                ->count(),
            $types,
        ));
    }

    /**
     * @param  array<int, ContentType>  $types
     * @return array<int, array<string, mixed>>
     */
    private function recent(array $types): array
    {
        return array_values(array_map(
            fn (ContentType $type): array => [
                ...$this->latest($type->model()),
                'type' => $type->value,
                'label' => $type->label(),
            ],
            $types,
        ));
    }

    /**
     * @template TModel of Model&IndexableContent
     *
     * @param  class-string<TModel>  $class
     * @return array<string, mixed>
     */
    private function latest(string $class): array
    {
        /** @var TModel|null $record */
        $record = $class::query()->latest('updated_at')->first();

        if ($record === null) {
            return ['title' => null, 'id' => null, 'updated_at' => null, 'is_published' => null];
        }

        return [
            'id' => $record->getKey(),
            'title' => $record->ragTitle(),
            'is_published' => (bool) $record->getAttribute('is_published'),
            'updated_at' => $record->getAttribute('updated_at')?->toIso8601String(),
        ];
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function upcoming(): array
    {
        /** @var Builder<AgendaEvent> $query */
        $query = AgendaEvent::query();

        return $query
            ->where('is_published', true)
            ->where('event_starts_at', '>=', now())
            ->orderBy('event_starts_at')
            ->limit(4)
            ->get()
            ->map(fn (AgendaEvent $event): array => [
                'id' => $event->id,
                'title' => $event->title,
                'starts_at' => $event->event_starts_at->toIso8601String(),
                'location' => $event->event_location,
                'unit' => $event->unit,
            ])
            ->all();
    }
}

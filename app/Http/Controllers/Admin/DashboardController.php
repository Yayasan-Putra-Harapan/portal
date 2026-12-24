<?php

namespace App\Http\Controllers\Admin;

use App\ContentType;
use App\Http\Controllers\Controller;
use App\IndexingStatus;
use App\Models\AgendaEvent;
use App\Models\Announcement;
use App\Models\Concerns\IndexableContent;
use App\Models\ContentVector;
use App\Models\GalleryItem;
use App\Models\RagTelemetryLog;
use App\Services\HumasSyncStatus;
use App\Services\Rag\QdrantVectorService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class DashboardController extends Controller
{
    public function __construct(
        private readonly HumasSyncStatus $humasSync,
        private readonly QdrantVectorService $qdrant,
    ) {}

    public function __invoke(): Response
    {
        $types = [
            ContentType::News,
            ContentType::Announcement,
            ContentType::Agenda,
            ContentType::Program,
            ContentType::Profile,
        ];

        $counts = array_map(fn (ContentType $type): array => $this->typeCount($type), $types);
        $gallery = $this->galleryStats();

        $published = array_sum(array_column($counts, 'published'));
        $drafts = array_sum(array_column($counts, 'drafts'));
        $scheduled = array_sum(array_column($counts, 'scheduled'));
        $content = array_sum(array_column($counts, 'total'));

        $indexing = ['pending' => 0, 'processing' => 0, 'indexed' => 0, 'failed' => 0];

        foreach ($counts as $count) {
            foreach ($indexing as $status => $value) {
                $indexing[$status] = $value + (int) ($count['indexing'][$status] ?? 0);
            }
        }

        return Inertia::render('admin/dashboard', [
            'counts' => $counts,
            'gallery' => $gallery,
            'galleryCount' => $gallery['total'],
            'totals' => [
                'entries' => $content + $gallery['total'],
                'content' => $content,
                'published' => $published,
                'drafts' => $drafts,
                'scheduled' => $scheduled,
                'indexed' => $indexing['indexed'],
                'pending' => $indexing['pending'],
                'processing' => $indexing['processing'],
                'failed' => $indexing['failed'],
                'queued_jobs' => $this->tableCount('jobs'),
                'failed_jobs' => $this->tableCount('failed_jobs'),
            ],
            'recent' => $this->recent($types),
            'upcoming' => $this->upcoming(),
            'humasSync' => $this->humasSync->current(),
            'rag' => $this->ragOverview(),
            'announcementsExpiring' => Announcement::query()
                ->published()
                ->whereNotNull('expires_at')
                ->where('expires_at', '>', now())
                ->where('expires_at', '<=', now()->addDays(3))
                ->count(),
        ]);
    }

    /**
     * @return array{
     *     type: string,
     *     label: string,
     *     total: int,
     *     published: int,
     *     drafts: int,
     *     scheduled: int,
     *     indexing: array{pending: int, processing: int, indexed: int, failed: int}
     * }
     */
    private function typeCount(ContentType $type): array
    {
        $model = $type->model();
        $total = $model::query()->count();
        $published = $model::query()->published()->count();
        $scheduled = $model::query()
            ->where('is_published', true)
            ->where('published_at', '>', now())
            ->count();

        /** @var array<string, int> $rawStatuses */
        $rawStatuses = $model::query()
            ->selectRaw('indexing_status, count(*) as aggregate')
            ->groupBy('indexing_status')
            ->pluck('aggregate', 'indexing_status')
            ->map(fn ($value): int => (int) $value)
            ->all();

        $indexing = [];

        foreach (IndexingStatus::cases() as $status) {
            $indexing[$status->value] = $rawStatuses[$status->value] ?? 0;
        }

        return [
            'type' => $type->value,
            'label' => $type->label(),
            'total' => $total,
            'published' => $published,
            'drafts' => max(0, $total - $published),
            'scheduled' => $scheduled,
            'indexing' => $indexing,
        ];
    }

    /**
     * @return array{total: int, published: int, drafts: int}
     */
    private function galleryStats(): array
    {
        $total = GalleryItem::query()->count();
        $published = GalleryItem::query()->published()->count();

        return [
            'total' => $total,
            'published' => $published,
            'drafts' => max(0, $total - $published),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function ragOverview(): array
    {
        $trend = $this->trend();
        $chatLatency = $this->latencyStats(['chat_query']);
        $indexingLatency = $this->latencyStats(['indexing_create', 'indexing_update']);

        $chatTotal = (int) RagTelemetryLog::query()
            ->where('operation_type', 'chat_query')
            ->count();
        $chatRefused = (int) RagTelemetryLog::query()
            ->where('operation_type', 'chat_query')
            ->whereNull('llm_generation_ms')
            ->count();

        $sources = (int) DB::query()
            ->fromSub(
                ContentVector::query()->select('content_type', 'content_id')->distinct(),
                'content_sources',
            )
            ->count();

        return [
            'chunks' => (int) ContentVector::query()->count(),
            'sources' => $sources,
            'chat' => [
                ...$chatLatency,
                'total' => $chatTotal,
                'answered' => max(0, $chatTotal - $chatRefused),
                'refused' => $chatRefused,
                'last_7_days' => array_sum(array_column($trend, 'chats')),
            ],
            'indexing' => $indexingLatency,
            'qdrant' => $this->qdrantStatus(),
            'trend' => $trend,
        ];
    }

    /**
     * @param  array<int, string>  $operations
     * @return array{avg_ms: float|null, p95_ms: float|null, count: int}
     */
    private function latencyStats(array $operations): array
    {
        $query = RagTelemetryLog::query()->whereIn('operation_type', $operations);
        $count = (int) (clone $query)->count();

        if ($count === 0) {
            return ['avg_ms' => null, 'p95_ms' => null, 'count' => 0];
        }

        $avg = (clone $query)->avg('total_latency_ms');
        $offset = max(0, (int) ceil($count * 0.95) - 1);
        $p95 = (clone $query)
            ->orderBy('total_latency_ms')
            ->skip($offset)
            ->take(1)
            ->value('total_latency_ms');

        return [
            'avg_ms' => $avg !== null ? round((float) $avg, 1) : null,
            'p95_ms' => $p95 !== null ? round((float) $p95, 1) : null,
            'count' => $count,
        ];
    }

    /**
     * Daily chat and indexing volume for the last seven days.
     *
     * @return list<array{date: string, label: string, chats: int, indexing: int}>
     */
    private function trend(): array
    {
        $start = now()->subDays(6)->startOfDay();
        $days = [];

        for ($i = 6; $i >= 0; $i--) {
            $date = now()->subDays($i)->startOfDay();

            $days[$date->toDateString()] = [
                'date' => $date->toDateString(),
                'label' => $date->locale('id')->translatedFormat('D'),
                'chats' => 0,
                'indexing' => 0,
            ];
        }

        $logs = RagTelemetryLog::query()
            ->where('created_at', '>=', $start)
            ->get(['operation_type', 'created_at']);

        foreach ($logs as $log) {
            $key = $log->created_at?->toDateString();

            if ($key === null || ! isset($days[$key])) {
                continue;
            }

            if ($log->operation_type === 'chat_query') {
                $days[$key]['chats']++;
            } elseif (str_starts_with((string) $log->operation_type, 'indexing_')) {
                $days[$key]['indexing']++;
            }
        }

        return array_values($days);
    }

    /**
     * Cached Qdrant snapshot with a short timeout so a down vector database
     * never stalls the dashboard for long.
     *
     * @return array{available: bool, status?: string, points?: int, dimension?: int, error?: string}
     */
    private function qdrantStatus(): array
    {
        return Cache::remember('dashboard:qdrant_status', 30, function (): array {
            try {
                return $this->qdrant->collectionInfo(2);
            } catch (Throwable) {
                return [
                    'available' => false,
                    'error' => 'Qdrant tidak dapat dihubungi.',
                ];
            }
        });
    }

    private function tableCount(string $table): int
    {
        if (! Schema::hasTable($table)) {
            return 0;
        }

        return (int) DB::table($table)->count();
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
            ->published()
            ->where('event_starts_at', '>=', now()->startOfDay())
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

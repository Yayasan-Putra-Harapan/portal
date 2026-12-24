<?php

namespace App\Http\Controllers;

use App\Models\AgendaEvent;
use App\Models\Announcement;
use App\Models\FoundationProfile;
use App\Models\GalleryItem;
use App\Models\News;
use App\Models\Program;
use App\Services\CalendarService;
use App\Services\HtmlSanitizer;
use App\Services\HumasClient;
use App\Services\MdmClient;
use App\Services\SeoService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Pagination\LengthAwarePaginator;
use Inertia\Inertia;
use Inertia\Response;

class PortalController extends Controller
{
    public function __construct(
        private readonly MdmClient $mdm,
        private readonly HumasClient $humas,
        private readonly HtmlSanitizer $sanitizer,
        private readonly SeoService $seo,
        private readonly CalendarService $calendar,
    ) {}

    public function home(): Response
    {
        return Inertia::render('public/home', [
            'facilities' => $this->mdm->facilitySummary(),
            'buildings' => $this->mdm->bangunan(),
            'ekstrakurikulerCount' => count($this->mdm->ekstrakurikuler()),
            'gallery' => $this->galleryItems(5),
            'news' => $this->newsPosts(3),
            'agenda' => $this->agendaEvents(null, 4),
            'programs' => $this->programCards(),
        ]);
    }

    public function profil(): Response
    {
        return Inertia::render('public/profil', [
            'profile' => FoundationProfile::current()->toContent(),
        ]);
    }

    public function units(): Response
    {
        return Inertia::render('public/units', [
            'mdmUnits' => $this->mdm->units(),
            'facilities' => $this->mdm->facilitySummary(),
            'buildings' => $this->mdm->bangunan(),
        ]);
    }

    public function program(): Response
    {
        return Inertia::render('public/program', [
            'ekstrakurikuler' => $this->mdm->ekstrakurikuler(),
            'programs' => $this->programDetails(),
        ]);
    }

    /**
     * Published programs for the home page cards.
     *
     * @return list<array{slug: string, title: string, summary: string|null, unit: string|null}>
     */
    private function programCards(): array
    {
        return array_values(Program::query()
            ->published()
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->map(fn (Program $program): array => [
                'slug' => $program->slug,
                'title' => $program->title,
                'summary' => $program->excerpt,
                'unit' => $program->unit,
            ])
            ->all());
    }

    /**
     * Published programs with sanitised rich text for the program page.
     *
     * @return list<array{slug: string, title: string, summary: string|null, unit: string|null, body_html: string}>
     */
    private function programDetails(): array
    {
        return array_values(Program::query()
            ->published()
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->map(fn (Program $program): array => [
                'slug' => $program->slug,
                'title' => $program->title,
                'summary' => $program->excerpt,
                'unit' => $program->unit,
                'body_html' => $this->sanitizer->clean($program->body),
            ])
            ->all());
    }

    public function news(Request $request): Response
    {
        $unitId = $this->unitFilter($request);
        $paginator = $this->newsQuery($unitId)
            ->paginate(9)
            ->withQueryString()
            ->through(fn (News $news): array => $this->newsPayload($news));

        return Inertia::render('public/news-index', [
            'posts' => $paginator->items(),
            'pagination' => $this->paginationMeta($paginator),
            'units' => $this->unitOptions(),
            'unitId' => $unitId,
        ]);
    }

    public function newsShow(string $slug): Response
    {
        $news = News::query()->published()->where('slug', $slug)->first();

        if ($news === null) {
            abort(404);
        }

        $post = [...$this->newsPayload($news), 'body_html' => $this->sanitizer->clean($news->body)];

        return Inertia::render('public/post-show', [
            'head' => $this->seo->forPost($news),
            'slug' => $slug,
            'kind' => 'berita',
            'post' => $post,
            'related' => $this->relatedContent($news, false),
        ]);
    }

    public function announcements(Request $request): Response
    {
        $unitId = $this->unitFilter($request);
        $paginator = $this->announcementQuery($unitId)
            ->paginate(9)
            ->withQueryString()
            ->through(fn (Announcement $item): array => $this->announcementPayload($item));

        return Inertia::render('public/announcements', [
            'posts' => $paginator->items(),
            'pagination' => $this->paginationMeta($paginator),
            'units' => $this->unitOptions(),
            'unitId' => $unitId,
        ]);
    }

    public function announcementShow(string $slug): Response
    {
        $announcement = $this->announcementQuery()
            ->where('slug', $slug)
            ->first();

        if ($announcement === null) {
            abort(404);
        }

        $post = [...$this->announcementPayload($announcement), 'body_html' => $this->sanitizer->clean($announcement->body)];

        return Inertia::render('public/post-show', [
            'head' => $this->seo->forPost($announcement),
            'slug' => $slug,
            'kind' => 'pengumuman',
            'post' => $post,
            'related' => $this->relatedContent($announcement, true),
        ]);
    }

    public function agenda(Request $request): Response
    {
        $unitId = $this->unitFilter($request);

        return Inertia::render('public/agenda', [
            'events' => $this->agendaEvents($unitId),
            'pastEvents' => $this->agendaEvents($unitId, 20, true),
            'units' => $this->unitOptions(),
            'unitId' => $unitId,
        ]);
    }

    public function agendaCalendar(AgendaEvent $event): HttpResponse
    {
        abort_unless($event->is_published, 404);

        return response($this->calendar->ics($event))
            ->header('Content-Type', 'text/calendar; charset=UTF-8')
            ->header('Content-Disposition', 'attachment; filename="agenda-'.$event->id.'.ics"');
    }

    public function gallery(): Response
    {
        return Inertia::render('public/gallery', [
            'items' => $this->galleryItems(),
        ]);
    }

    public function contact(): Response
    {
        return Inertia::render('public/contact');
    }

    /**
     * Published "berita" from the synced mirror.
     *
     * @return Builder<News>
     */
    private function newsQuery(?int $unitId = null): Builder
    {
        $query = News::query()
            ->published()
            ->orderByDesc('is_pinned')
            ->orderByDesc('published_at');

        $this->applyUnitFilter($query, $unitId);

        return $query;
    }

    /**
     * Currently valid "pengumuman" from the synced mirror.
     *
     * @return Builder<Announcement>
     */
    private function announcementQuery(?int $unitId = null): Builder
    {
        $query = Announcement::query()
            ->published()
            ->notExpired()
            ->orderByDesc('is_pinned')
            ->orderByDesc('published_at');

        $this->applyUnitFilter($query, $unitId);

        return $query;
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function newsPosts(?int $limit = null, ?int $unitId = null): array
    {
        $query = $this->newsQuery($unitId);

        if ($limit !== null) {
            $query->limit($limit);
        }

        return $query->get()->map(fn (News $news): array => $this->newsPayload($news))->values()->all();
    }

    /**
     * Agenda events from the synced mirror, split into upcoming or past.
     *
     * @return array<int, array<string, mixed>>
     */
    private function agendaEvents(?int $unitId = null, ?int $limit = null, bool $past = false): array
    {
        $query = AgendaEvent::query()->published();
        $startOfDay = now()->startOfDay();

        if ($past) {
            $query->where('event_starts_at', '<', $startOfDay)
                ->orderByDesc('event_starts_at');
        } else {
            $query->where('event_starts_at', '>=', $startOfDay)
                ->orderBy('event_starts_at');
        }

        if ($limit !== null) {
            $query->limit($limit);
        }

        $this->applyUnitFilter($query, $unitId);

        return $query->get()
            ->map(fn (AgendaEvent $event): array => [
                'id' => $event->id,
                'title' => $event->title,
                'date' => $event->event_starts_at->toDateString(),
                'time' => $event->event_starts_at->format('H.i'),
                'end_time' => $event->event_ends_at?->format('H.i'),
                'location' => $event->event_location,
                'unit' => $event->unit,
                'description' => $event->excerpt ?? strip_tags($event->body),
                'google_calendar_url' => $past ? null : $this->calendar->googleUrl($event),
            ])
            ->values()
            ->all();
    }

    /**
     * Filter mirror rows by unit code resolved from the Humas unit list.
     *
     * New rows carry resolved `unit_codes`; older rows without the JSON list
     * fall back to the legacy label match.
     *
     * @template TModel of News|Announcement|AgendaEvent
     *
     * @param  Builder<TModel>  $query
     */
    private function applyUnitFilter(Builder $query, ?int $unitId): void
    {
        if ($unitId === null) {
            return;
        }

        $kode = null;

        foreach ($this->unitOptions() as $unit) {
            if ($unit['id'] === $unitId) {
                $kode = $unit['kode'];
                break;
            }
        }

        if ($kode === null || $kode === '') {
            $query->whereRaw('1 = 0');

            return;
        }

        $query->where(function (Builder $query) use ($kode): void {
            $query->whereJsonContains('unit_codes', $kode)
                ->orWhere(function (Builder $query) use ($kode): void {
                    $query->whereNull('unit_codes')
                        ->where('unit', 'like', "%{$kode}%");
                });
        });
    }

    /**
     * Gallery items from Humas, falling back to the local gallery when Humas
     * is disabled, fails, or returns no items.
     *
     * @return array<int, array<string, mixed>>
     */
    private function galleryItems(?int $limit = null): array
    {
        if ($this->humas->enabled()) {
            $items = $this->humas->gallery($limit !== null ? ['per_page' => $limit] : []);

            if ($items !== []) {
                return $limit !== null ? array_slice($items, 0, $limit) : $items;
            }
        }

        return GalleryItem::query()
            ->published()
            ->orderBy('sort_order')
            ->orderByDesc('id')
            ->when($limit !== null, fn ($query) => $query->limit($limit))
            ->get()
            ->map(function (GalleryItem $item): ?array {
                if ($item->type === 'video') {
                    return $item->youtube_id ? [
                        'type' => 'video',
                        'youtubeId' => $item->youtube_id,
                        'title' => $item->title,
                        'caption' => $item->caption,
                    ] : null;
                }

                return $item->image_url ? [
                    'type' => 'image',
                    'src' => $item->image_url,
                    'alt' => $item->title,
                    'caption' => $item->caption,
                ] : null;
            })
            ->filter()
            ->values()
            ->all();
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function relatedContent(News|Announcement $current, bool $announcement): array
    {
        if ($announcement) {
            return $this->announcementQuery()
                ->whereKeyNot($current->getKey())
                ->reorder('published_at', 'desc')
                ->limit(2)
                ->get()
                ->map(fn (Announcement $item): array => $this->announcementPayload($item))
                ->all();
        }

        return $this->newsQuery()
            ->whereKeyNot($current->getKey())
            ->reorder('published_at', 'desc')
            ->limit(2)
            ->get()
            ->map(fn (News $item): array => $this->newsPayload($item))
            ->all();
    }

    /**
     * @param  LengthAwarePaginator<int, mixed>  $paginator
     * @return array{current_page: int, last_page: int, per_page: int, total: int, from: int|null, to: int|null, prev_page_url: string|null, next_page_url: string|null}
     */
    private function paginationMeta(LengthAwarePaginator $paginator): array
    {
        return [
            'current_page' => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'per_page' => $paginator->perPage(),
            'total' => $paginator->total(),
            'from' => $paginator->firstItem(),
            'to' => $paginator->lastItem(),
            'prev_page_url' => $paginator->previousPageUrl(),
            'next_page_url' => $paginator->nextPageUrl(),
        ];
    }

    private function unitFilter(Request $request): ?int
    {
        $value = $request->query('unit_id');

        return is_numeric($value) ? (int) $value : null;
    }

    /**
     * @return array<int, array{id:int, kode:string, nama:string, jenjang:string}>
     */
    private function unitOptions(): array
    {
        return $this->humas->enabled() ? $this->humas->units() : [];
    }

    /**
     * @return array<string, mixed>
     */
    private function newsPayload(News $news): array
    {
        return [
            'id' => $news->id,
            'slug' => $news->slug,
            'category' => 'berita',
            'title' => $news->title,
            'unit' => $news->unit,
            'date' => $news->published_at?->toDateString(),
            'image' => $news->cover_url,
            'image_alt' => $news->cover_alt,
            'excerpt' => $news->excerpt,
            'pinned' => $news->is_pinned,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function announcementPayload(Announcement $announcement): array
    {
        return [
            'id' => $announcement->id,
            'slug' => $announcement->slug,
            'category' => 'pengumuman',
            'title' => $announcement->title,
            'unit' => $announcement->unit,
            'date' => $announcement->published_at?->toDateString(),
            'image' => null,
            'image_alt' => null,
            'excerpt' => $announcement->excerpt,
            'pinned' => $announcement->is_pinned,
        ];
    }
}

<?php

namespace App\Http\Controllers;

use App\Models\AgendaEvent;
use App\Models\Announcement;
use App\Models\FoundationProfile;
use App\Models\GalleryItem;
use App\Models\News;
use App\Models\Program;
use App\Services\HtmlSanitizer;
use App\Services\HumasClient;
use App\Services\MdmClient;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PortalController extends Controller
{
    public function __construct(
        private readonly MdmClient $mdm,
        private readonly HumasClient $humas,
        private readonly HtmlSanitizer $sanitizer,
    ) {}

    public function home(): Response
    {
        return Inertia::render('public/home', [
            'facilities' => $this->mdm->facilitySummary(),
            'buildings' => $this->mdm->bangunan(),
            'ekstrakurikulerCount' => count($this->mdm->ekstrakurikuler()),
            'gallery' => $this->galleryItems(5),
            'news' => $this->newsPosts(3),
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
        return Program::query()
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
            ->values()
            ->all();
    }

    /**
     * Published programs with sanitised rich text for the program page.
     *
     * @return list<array{slug: string, title: string, summary: string|null, unit: string|null, body_html: string}>
     */
    private function programDetails(): array
    {
        return Program::query()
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
            ->values()
            ->all();
    }

    public function news(Request $request): Response
    {
        return Inertia::render('public/news-index', [
            'posts' => $this->newsPosts(null, $this->unitFilter($request)),
            'units' => $this->unitOptions(),
            'unitId' => $this->unitFilter($request),
        ]);
    }

    public function newsShow(string $slug): Response
    {
        $post = null;
        $related = [];

        if ($this->humas->enabled()) {
            $found = $this->humas->publication($slug);

            if ($found !== null) {
                $post = [...$this->withoutBody([$found])[0], 'body_html' => $this->sanitizer->clean($found['body'])];
                $related = $this->relatedNews($slug);
            }
        }

        if ($post === null) {
            $news = News::query()->published()->where('slug', $slug)->first();

            $post = $news ? [...$this->newsPayload($news), 'body_html' => $this->sanitizer->clean($news->body)] : null;
            $related = $news ? $this->relatedNewsFromDatabase($news, false) : [];
        }

        return Inertia::render('public/post-show', [
            'slug' => $slug,
            'kind' => 'berita',
            'post' => $post,
            'related' => $related,
        ]);
    }

    public function announcements(Request $request): Response
    {
        return Inertia::render('public/announcements', [
            'posts' => $this->announcementPosts($this->unitFilter($request)),
            'units' => $this->unitOptions(),
            'unitId' => $this->unitFilter($request),
        ]);
    }

    public function announcementShow(string $slug): Response
    {
        $post = null;
        $related = [];

        if ($this->humas->enabled()) {
            $found = $this->humas->publication($slug);

            if ($found !== null) {
                $post = [...$this->withoutBody([$found])[0], 'body_html' => $this->sanitizer->clean($found['body'])];
                $related = $this->relatedAnnouncements($slug);
            }
        }

        if ($post === null) {
            $announcement = Announcement::query()->published()->where('slug', $slug)->first();

            $post = $announcement ? [...$this->announcementPayload($announcement), 'body_html' => $this->sanitizer->clean($announcement->body)] : null;
            $related = $announcement ? $this->relatedNewsFromDatabase($announcement, true) : [];
        }

        return Inertia::render('public/post-show', [
            'slug' => $slug,
            'kind' => 'pengumuman',
            'post' => $post,
            'related' => $related,
        ]);
    }

    public function agenda(Request $request): Response
    {
        $unitId = $this->unitFilter($request);

        if ($this->humas->enabled()) {
            $events = $this->humas->agenda($unitId !== null ? ['unit_id' => $unitId] : []);
        } else {
            $events = AgendaEvent::query()
                ->published()
                ->orderBy('event_starts_at')
                ->get()
                ->map(fn (AgendaEvent $event): array => [
                    'id' => $event->id,
                    'title' => $event->title,
                    'date' => $event->event_starts_at->toDateString(),
                    'time' => $event->event_starts_at->format('H.i'),
                    'end_time' => $event->event_ends_at?->format('H.i'),
                    'location' => $event->event_location,
                    'unit' => $event->unit,
                    'description' => $event->excerpt ?? strip_tags($event->body),
                ])
                ->values()
                ->all();
        }

        return Inertia::render('public/agenda', [
            'events' => $events,
            'units' => $this->unitOptions(),
            'unitId' => $unitId,
        ]);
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
     * Publications used as "berita" (excludes pengumuman), from Humas with a
     * database fallback when Humas is disabled or returns nothing.
     *
     * @return array<int, array<string, mixed>>
     */
    private function newsPosts(?int $limit = null, ?int $unitId = null): array
    {
        if ($this->humas->enabled()) {
            $query = array_filter([
                'unit_id' => $unitId,
                'per_page' => $limit,
            ], fn ($value): bool => $value !== null);

            $rows = array_values(array_filter(
                $this->humas->publications($query),
                fn (array $row): bool => ($row['category'] ?? '') !== 'pengumuman',
            ));

            return $this->withoutBody($limit !== null ? array_slice($rows, 0, $limit) : $rows);
        }

        $query = News::query()->published()->orderByDesc('is_pinned')->orderByDesc('published_at');

        if ($limit !== null) {
            $query->limit($limit);
        }

        return $query->get()->map(fn (News $news): array => $this->newsPayload($news))->values()->all();
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function announcementPosts(?int $unitId = null): array
    {
        if ($this->humas->enabled()) {
            $rows = $this->humas->publications(array_filter([
                'unit_id' => $unitId,
                'jenis' => 'Pengumuman',
            ], fn ($value): bool => $value !== null));

            return $this->withoutBody($rows);
        }

        return Announcement::query()
            ->published()
            ->where(fn ($query) => $query->whereNull('expires_at')->orWhere('expires_at', '>', now()))
            ->orderByDesc('is_pinned')
            ->orderByDesc('published_at')
            ->get()
            ->map(fn (Announcement $item): array => $this->announcementPayload($item))
            ->values()
            ->all();
    }

    /**
     * Gallery items from Humas, falling back to the local gallery table.
     *
     * @return array<int, array<string, mixed>>
     */
    private function galleryItems(?int $limit = null): array
    {
        if ($this->humas->enabled()) {
            $items = $this->humas->gallery($limit !== null ? ['per_page' => $limit] : []);

            return $limit !== null ? array_slice($items, 0, $limit) : $items;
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
    private function relatedNews(string $slug): array
    {
        $rows = array_values(array_filter(
            $this->humas->publications(),
            fn (array $row): bool => ($row['slug'] ?? '') !== $slug && ($row['category'] ?? '') !== 'pengumuman',
        ));

        return $this->withoutBody(array_slice($rows, 0, 2));
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function relatedAnnouncements(string $slug): array
    {
        $rows = array_values(array_filter(
            $this->humas->publications(['jenis' => 'Pengumuman']),
            fn (array $row): bool => ($row['slug'] ?? '') !== $slug,
        ));

        return $this->withoutBody(array_slice($rows, 0, 2));
    }

    /**
     * Remove the raw body from list payloads (only detail views need it).
     *
     * @param  array<int, array<string, mixed>>  $rows
     * @return array<int, array<string, mixed>>
     */
    private function withoutBody(array $rows): array
    {
        return array_map(function (array $row): array {
            unset($row['body']);

            return $row;
        }, array_values($rows));
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function relatedNewsFromDatabase(News|Announcement $current, bool $announcement): array
    {
        $query = $announcement ? Announcement::query() : News::query();

        return $query
            ->published()
            ->whereKeyNot($current->getKey())
            ->latest('published_at')
            ->limit(2)
            ->get()
            ->map(fn ($item): array => $announcement ? $this->announcementPayload($item) : $this->newsPayload($item))
            ->values()
            ->all();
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

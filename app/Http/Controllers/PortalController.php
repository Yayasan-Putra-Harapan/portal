<?php

namespace App\Http\Controllers;

use App\Models\AgendaEvent;
use App\Models\Announcement;
use App\Models\GalleryItem;
use App\Models\News;
use App\Services\HtmlSanitizer;
use App\Services\MdmClient;
use Inertia\Inertia;
use Inertia\Response;

class PortalController extends Controller
{
    public function __construct(
        private readonly MdmClient $mdm,
        private readonly HtmlSanitizer $sanitizer,
    ) {}

    public function home(): Response
    {
        return Inertia::render('public/home', [
            'facilities' => $this->mdm->facilitySummary(),
            'buildings' => $this->mdm->bangunan(),
            'ekstrakurikulerCount' => count($this->mdm->ekstrakurikuler()),
            'gallery' => $this->galleryPayload(5),
            'news' => News::query()
                ->published()
                ->orderByDesc('is_pinned')
                ->orderByDesc('published_at')
                ->limit(3)
                ->get()
                ->map(fn (News $news): array => $this->newsPayload($news))
                ->values()
                ->all(),
        ]);
    }

    public function profil(): Response
    {
        return Inertia::render('public/profil');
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
        ]);
    }

    public function news(): Response
    {
        return Inertia::render('public/news-index', [
            'posts' => News::query()
                ->published()
                ->orderByDesc('is_pinned')
                ->orderByDesc('published_at')
                ->get()
                ->map(fn (News $news): array => $this->newsPayload($news))
                ->values()
                ->all(),
        ]);
    }

    public function newsShow(string $slug): Response
    {
        $news = News::query()->published()->where('slug', $slug)->first();

        return Inertia::render('public/post-show', [
            'slug' => $slug,
            'kind' => 'berita',
            'post' => $news ? [...$this->newsPayload($news), 'body_html' => $this->sanitizer->clean($news->body)] : null,
            'related' => $news
                ? News::query()
                    ->published()
                    ->whereKeyNot($news->getKey())
                    ->latest('published_at')
                    ->limit(2)
                    ->get()
                    ->map(fn (News $item): array => $this->newsPayload($item))
                    ->values()
                    ->all()
                : [],
        ]);
    }

    public function announcements(): Response
    {
        return Inertia::render('public/announcements', [
            'posts' => Announcement::query()
                ->published()
                ->where(fn ($query) => $query->whereNull('expires_at')->orWhere('expires_at', '>', now()))
                ->orderByDesc('is_pinned')
                ->orderByDesc('published_at')
                ->get()
                ->map(fn (Announcement $item): array => $this->announcementPayload($item))
                ->values()
                ->all(),
        ]);
    }

    public function announcementShow(string $slug): Response
    {
        $announcement = Announcement::query()->published()->where('slug', $slug)->first();

        return Inertia::render('public/post-show', [
            'slug' => $slug,
            'kind' => 'pengumuman',
            'post' => $announcement
                ? [...$this->announcementPayload($announcement), 'body_html' => $this->sanitizer->clean($announcement->body)]
                : null,
            'related' => $announcement
                ? Announcement::query()
                    ->published()
                    ->whereKeyNot($announcement->getKey())
                    ->latest('published_at')
                    ->limit(2)
                    ->get()
                    ->map(fn (Announcement $item): array => $this->announcementPayload($item))
                    ->values()
                    ->all()
                : [],
        ]);
    }

    public function agenda(): Response
    {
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

        return Inertia::render('public/agenda', [
            'events' => $events,
        ]);
    }

    public function gallery(): Response
    {
        return Inertia::render('public/gallery', [
            'items' => $this->galleryPayload(),
        ]);
    }

    public function contact(): Response
    {
        return Inertia::render('public/contact');
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function galleryPayload(?int $limit = null): array
    {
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

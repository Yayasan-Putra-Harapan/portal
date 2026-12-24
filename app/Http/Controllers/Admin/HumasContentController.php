<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AgendaEvent;
use App\Models\Announcement;
use App\Models\News;
use App\Services\HumasSyncStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Read-only listing of content owned by Humas, read from the synced mirror so
 * what the admin sees matches what the RAG index and the public portal use.
 * Editing happens in the Humas panel.
 */
class HumasContentController extends Controller
{
    public function __construct(private readonly HumasSyncStatus $humasSync) {}

    public function news(Request $request): Response
    {
        $query = News::query()
            ->orderByDesc('is_pinned')
            ->orderByDesc('published_at');

        return $this->listing($request, 'news', 'Berita', $query, '/berita');
    }

    public function announcements(Request $request): Response
    {
        $query = Announcement::query()
            ->orderByDesc('is_pinned')
            ->orderByDesc('published_at');

        return $this->listing($request, 'announcements', 'Pengumuman', $query, '/pengumuman');
    }

    public function agenda(Request $request): Response
    {
        $query = AgendaEvent::query()->orderBy('event_starts_at');

        return $this->listing($request, 'agenda', 'Agenda', $query, '/agenda');
    }

    /**
     * @template TModel of News|Announcement|AgendaEvent
     *
     * @param  Builder<TModel>  $query
     */
    private function listing(Request $request, string $viewDir, string $label, Builder $query, string $publicUrl): Response
    {
        $search = trim((string) $request->query('q', ''));

        $rows = $query
            ->when($search !== '', function (Builder $query) use ($search): void {
                $query->where(function (Builder $query) use ($search): void {
                    $query->where('title', 'like', "%{$search}%")
                        ->orWhere('slug', 'like', "%{$search}%");
                });
            })
            ->paginate(15)
            ->withQueryString()
            ->through(fn (News|Announcement|AgendaEvent $item): array => $this->row($item));

        return Inertia::render("admin/{$viewDir}/index", [
            'kind' => $viewDir,
            'label' => $label,
            'rows' => $rows,
            'filters' => ['q' => $search],
            'publicPath' => $publicUrl,
            'manageUrl' => (string) (config('services.humas.admin_url') ?: config('services.humas.base_url')),
            'syncStatus' => $this->humasSync->current(),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function row(News|Announcement|AgendaEvent $item): array
    {
        $isAgenda = $item instanceof AgendaEvent;

        return [
            'id' => $item->getKey(),
            'title' => $item->title,
            'slug' => $item->slug,
            'unit' => $item->unit,
            'excerpt' => $item->excerpt,
            'date' => $isAgenda
                ? $item->event_starts_at->toIso8601String()
                : $item->published_at?->toIso8601String(),
            'meta' => $isAgenda ? $item->event_location : null,
            'indexing_status' => $item->indexing_status->value,
        ];
    }
}

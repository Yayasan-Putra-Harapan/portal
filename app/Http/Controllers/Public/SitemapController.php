<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Models\Announcement;
use App\Models\News;
use App\Services\SeoService;
use Illuminate\Http\Response;

class SitemapController extends Controller
{
    public function sitemap(SeoService $seo): Response
    {
        $pages = array_map(
            fn (string $name): array => ['url' => route($name), 'updated' => null],
            array_keys($seo->pages()),
        );
        $news = News::query()
            ->published()
            ->orderByDesc('published_at')
            ->get(['slug', 'updated_at'])
            ->map(fn (News $item): array => [
                'url' => route('public.berita.show', $item->slug),
                'updated' => $item->updated_at?->toAtomString(),
            ])
            ->all();
        $announcements = Announcement::query()
            ->published()
            ->notExpired()
            ->orderByDesc('published_at')
            ->get(['slug', 'updated_at'])
            ->map(fn (Announcement $item): array => [
                'url' => route('public.pengumuman.show', $item->slug),
                'updated' => $item->updated_at?->toAtomString(),
            ])
            ->all();

        return response()
            ->view('sitemap', ['entries' => [...$pages, ...$news, ...$announcements]])
            ->header('Content-Type', 'application/xml; charset=UTF-8');
    }

    public function robots(): Response
    {
        $lines = config('seo.indexing')
            ? ['User-agent: *', 'Disallow: /admin', 'Disallow: /cari', '', 'Sitemap: '.route('sitemap')]
            : ['User-agent: *', 'Disallow: /'];

        return response(implode("\n", $lines)."\n")
            ->header('Content-Type', 'text/plain; charset=UTF-8');
    }
}

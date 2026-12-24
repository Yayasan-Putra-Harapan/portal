<?php

namespace App\Services\Rag;

use App\ContentType;
use App\Models\Concerns\IndexableContent;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

/**
 * Maps retrieved chunks to public portal pages a visitor can open.
 */
class SourceLinkService
{
    private const LIMIT = 3;

    /** Chunks scoring this close to the best one count as an actual source. */
    private const SCORE_WINDOW = 0.05;

    /**
     * @param  array<int, array<string, mixed>>  $hits  Sorted by score, best first.
     * @return list<array{title: string, url: string}>
     */
    public function forHits(array $hits): array
    {
        $best = (float) ($hits[0]['score'] ?? 0);

        return collect($hits)
            ->filter(fn (array $hit): bool => $best - (float) ($hit['score'] ?? 0) <= self::SCORE_WINDOW)
            ->map(fn (array $hit): ?array => $this->link((string) ($hit['payload']['deterministic_key'] ?? '')))
            ->filter()
            ->unique('url')
            ->take(self::LIMIT)
            ->values()
            ->all();
    }

    /**
     * @return array{title: string, url: string}|null
     */
    private function link(string $key): ?array
    {
        if (str_starts_with($key, 'site_')) {
            return $this->siteLink(Str::after($key, 'site_'));
        }

        if (preg_match('/^([a-z]+)_(\d+)_chunk_\d+$/', $key, $matches) !== 1) {
            return null;
        }

        $type = ContentType::tryFrom($matches[1]);
        /** @var (Model&IndexableContent)|null $record */
        $record = $type?->model()::query()->published()->find((int) $matches[2]);

        if ($record === null) {
            return null;
        }

        $slug = (string) $record->getAttribute('slug');

        return match ($type) {
            ContentType::News => ['title' => $record->ragTitle(), 'url' => route('public.berita.show', $slug, false)],
            ContentType::Announcement => ['title' => $record->ragTitle(), 'url' => route('public.pengumuman.show', $slug, false)],
            ContentType::Agenda => ['title' => 'Agenda kegiatan', 'url' => route('public.agenda', absolute: false)],
            ContentType::Program => ['title' => $record->ragTitle(), 'url' => route('public.program', absolute: false)."#{$slug}"],
            ContentType::Profile => ['title' => 'Tentang yayasan', 'url' => route('public.profil', absolute: false)],
            ContentType::Faq => null,
        };
    }

    /**
     * @return array{title: string, url: string}
     */
    private function siteLink(string $key): array
    {
        return match (true) {
            $key === 'contact' => ['title' => 'Kontak yayasan', 'url' => route('public.contact', absolute: false)],
            str_starts_with($key, 'unit_') => [
                'title' => 'Unit '.Str::of($key)->after('unit_')->replace('-', ' ')->upper(),
                'url' => route('public.units', absolute: false).'#'.Str::after($key, 'unit_'),
            ],
            $key === 'units' => ['title' => 'Unit pendidikan', 'url' => route('public.units', absolute: false)],
            default => ['title' => 'Tentang yayasan', 'url' => route('public.profil', absolute: false)],
        };
    }
}

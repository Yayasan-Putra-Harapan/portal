<?php

namespace App\Services;

use App\Models\AgendaEvent;
use App\Models\Announcement;
use App\Models\Concerns\IndexableContent;
use App\Models\EducationUnit;
use App\Models\News;
use App\Models\Program;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

/**
 * Keyword search over everything the public portal shows. A result must
 * contain every word of the query; matches in the title come first.
 *
 * @phpstan-type SearchResult array{title: string, url: string, date: string|null, excerpt: string}
 */
class SiteSearch
{
    private const PER_GROUP = 6;

    private const CANDIDATES = 40;

    public function __construct(private readonly SeoService $seo) {}

    /**
     * @return list<array{label: string, results: list<SearchResult>}>
     */
    public function search(string $query): array
    {
        $words = $this->words($query);

        if ($words === []) {
            return [];
        }

        $groups = [
            ['label' => 'Halaman', 'results' => $this->pages($words)],
            ['label' => 'Jenjang', 'results' => $this->units($words)],
            ['label' => 'Program', 'results' => array_map(
                fn (Program $program): array => $this->result($words, $program, route('public.program').'#'.$program->slug),
                $this->best($words, $this->containing($words, Program::query()->published()->orderBy('sort_order'))->get()),
            )],
            ['label' => 'Berita', 'results' => array_map(
                fn (News $news): array => $this->result($words, $news, route('public.berita.show', $news->slug), $news->published_at),
                $this->best($words, $this->containing($words, News::query()->published()->orderByDesc('published_at'))->get()),
            )],
            ['label' => 'Pengumuman', 'results' => array_map(
                fn (Announcement $item): array => $this->result($words, $item, route('public.pengumuman.show', $item->slug), $item->published_at),
                $this->best($words, $this->containing($words, Announcement::query()->published()->notExpired()->orderByDesc('published_at'))->get()),
            )],
            ['label' => 'Agenda', 'results' => array_map(
                fn (AgendaEvent $event): array => $this->result($words, $event, route('public.agenda').'#agenda-'.$event->id, $event->event_starts_at),
                $this->best($words, $this->containing($words, AgendaEvent::query()->published()->orderByDesc('event_starts_at'))->get()),
            )],
        ];

        return array_values(array_filter($groups, fn (array $group): bool => $group['results'] !== []));
    }

    /**
     * @return list<string>
     */
    private function words(string $query): array
    {
        $words = preg_split('/\s+/u', mb_strtolower(trim($query)), -1, PREG_SPLIT_NO_EMPTY);

        return array_slice(array_values(array_unique($words ?: [])), 0, 6);
    }

    /**
     * @template TModel of Model
     *
     * @param  list<string>  $words
     * @param  Builder<TModel>  $query
     * @return Builder<TModel>
     */
    private function containing(array $words, Builder $query): Builder
    {
        foreach ($words as $word) {
            $query->whereAny(['title', 'excerpt', 'body', 'unit'], 'like', '%'.addcslashes($word, '%_\\').'%');
        }

        return $query->limit(self::CANDIDATES);
    }

    /**
     * Drops rows that only matched inside an HTML tag, and puts matches in the
     * title first.
     *
     * @template TModel of Model&IndexableContent
     *
     * @param  list<string>  $words
     * @param  Collection<int, TModel>  $rows
     * @return list<TModel>
     */
    private function best(array $words, Collection $rows): array
    {
        $inTitle = [];
        $elsewhere = [];

        foreach ($rows as $row) {
            if ($this->matches($words, $row->ragTitle())) {
                $inTitle[] = $row;
            } elseif ($this->matches($words, implode(' ', [
                $row->ragTitle(),
                $row->getAttribute('excerpt'),
                $row->getAttribute('unit'),
                $this->plain($row->ragBody()),
            ]))) {
                $elsewhere[] = $row;
            }
        }

        return array_slice([...$inTitle, ...$elsewhere], 0, self::PER_GROUP);
    }

    /**
     * @param  list<string>  $words
     * @return SearchResult
     */
    private function result(array $words, News|Announcement|AgendaEvent|Program $row, string $url, ?CarbonInterface $date = null): array
    {
        return [
            'title' => $row->title,
            'url' => $url,
            'date' => $date?->toDateString(),
            'excerpt' => $this->snippet($words, (string) $row->excerpt, $this->plain($row->body)),
        ];
    }

    /**
     * @param  list<string>  $words
     * @return list<SearchResult>
     */
    private function pages(array $words): array
    {
        $results = [];

        foreach ($this->seo->pages() as $route => $page) {
            // The home page description mentions almost everything.
            if ($route !== 'home' && $this->matches($words, "{$page['title']} {$page['description']}")) {
                $results[] = [
                    'title' => $page['title'],
                    'url' => route($route),
                    'date' => null,
                    'excerpt' => $page['description'],
                ];
            }
        }

        return $results;
    }

    /**
     * @param  list<string>  $words
     * @return list<SearchResult>
     */
    private function units(array $words): array
    {
        $results = [];

        foreach (EducationUnit::forPortal() as $unit) {
            $text = implode(' ', [
                $unit['name'], $unit['level'], $unit['ages'], $unit['tagline'],
                $unit['description'], $unit['address'], implode(' ', $unit['programs']),
            ]);

            if ($this->matches($words, $text)) {
                $results[] = [
                    'title' => $unit['name'],
                    'url' => route('public.units').'#'.$unit['slug'],
                    'date' => null,
                    'excerpt' => $this->snippet($words, (string) $unit['tagline'], $text),
                ];
            }
        }

        return $results;
    }

    /**
     * @param  list<string>  $words
     */
    private function matches(array $words, string $text): bool
    {
        return Str::containsAll($text, $words, ignoreCase: true);
    }

    /**
     * The summary when it holds a searched word, otherwise the passage of the
     * full text around the first one.
     *
     * @param  list<string>  $words
     */
    private function snippet(array $words, string $summary, string $text): string
    {
        if ($summary !== '' && ($text === '' || Str::contains($summary, $words, ignoreCase: true))) {
            return Str::limit($summary, 200);
        }

        foreach ($words as $word) {
            $passage = Str::excerpt($text, $word, ['radius' => 90]);

            if ($passage !== null) {
                return $passage;
            }
        }

        return Str::limit($summary !== '' ? $summary : $text, 200);
    }

    private function plain(string $html): string
    {
        $spaced = (string) preg_replace('/<(\/?(p|li|h\d|div|td)|br)\b/i', ' $0', $html);

        return Str::squish(html_entity_decode(strip_tags($spaced)));
    }
}

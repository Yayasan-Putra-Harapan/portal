<?php

namespace App\Services;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

/**
 * Read-only client for the yayasan Humas public API (publikasi, agenda, galeri,
 * unit, survei) plus the two public write endpoints (masukan, respon survei).
 *
 * Read methods are cached and never throw: when Humas is unreachable the portal
 * renders empty states instead of a broken page.
 *
 * @phpstan-type Post array{id:int, slug:string, category:string, title:string, unit:?string, date:?string, image:?string, image_alt:?string, excerpt:?string, pinned:bool, body:string}
 * @phpstan-type Agenda array{id:int, title:string, date:?string, time:?string, end_time:?string, location:?string, unit:?string, description:?string}
 */
class HumasClient
{
    /**
     * Active education units for filters and dropdowns.
     *
     * @return list<array{id:int, kode:string, nama:string, jenjang:string}>
     */
    public function units(): array
    {
        $items = $this->remember('units', fn (): array => $this->collection('units'));

        return array_map(fn (array $unit): array => [
            'id' => (int) ($unit['id'] ?? 0),
            'kode' => (string) ($unit['kode_unit'] ?? ''),
            'nama' => (string) ($unit['nama_unit'] ?? ''),
            'jenjang' => (string) ($unit['jenjang'] ?? ''),
        ], $items);
    }

    /**
     * Published publications (berita & pengumuman) mapped to the portal shape.
     *
     * @param  array<string, mixed>  $query
     * @return list<Post>
     */
    public function publications(array $query = []): array
    {
        $items = $this->remember('publications:'.md5((string) json_encode($query)), fn (): array => $this->collection('publikasi', $query));

        return $this->mapPublications($items);
    }

    /**
     * Uncached publications straight from Humas (used by the sync command).
     * Throws when Humas is unreachable so callers can abort safely.
     *
     * @param  array<string, mixed>  $query
     * @return list<Post>
     */
    public function freshPublications(array $query = []): array
    {
        return $this->freshPublicationsPage($query)['items'];
    }

    /**
     * One page of uncached publications together with the Humas paginator
     * metadata (when the endpoint returns a paginator envelope).
     *
     * @param  array<string, mixed>  $query
     * @return array{items: list<Post>, last_page: int|null, current_page: int|null}
     */
    public function freshPublicationsPage(array $query = []): array
    {
        if (! $this->enabled()) {
            return ['items' => [], 'last_page' => null, 'current_page' => null];
        }

        $page = $this->pagedCollection('publikasi', $query);

        return [
            'items' => $this->mapPublications($page['items']),
            'last_page' => $page['last_page'],
            'current_page' => $page['current_page'],
        ];
    }

    /**
     * Single publication by slug or id.
     *
     * @return Post|null
     */
    public function publication(string $slugOrId): ?array
    {
        $items = $this->remember('publication-item:'.$slugOrId, function () use ($slugOrId): array {
            $item = $this->single('publikasi/'.$slugOrId);

            return $item === [] ? [] : [$item];
        });

        return $items === [] ? null : $this->mapPublication($items[0]);
    }

    /**
     * Agenda kegiatan mapped to the portal shape.
     *
     * @param  array<string, mixed>  $query
     * @return list<Agenda>
     */
    public function agenda(array $query = []): array
    {
        $items = $this->remember('agenda:'.md5((string) json_encode($query)), fn (): array => $this->collection('agenda', $query));

        return $this->mapAgenda($items);
    }

    /**
     * Uncached agenda straight from Humas (used by the sync command).
     * Throws when Humas is unreachable so callers can abort safely.
     *
     * @param  array<string, mixed>  $query
     * @return list<Agenda>
     */
    public function freshAgenda(array $query = []): array
    {
        return $this->freshAgendaPage($query)['items'];
    }

    /**
     * One page of uncached agenda events together with Humas paginator metadata.
     *
     * @param  array<string, mixed>  $query
     * @return array{items: list<Agenda>, last_page: int|null, current_page: int|null}
     */
    public function freshAgendaPage(array $query = []): array
    {
        if (! $this->enabled()) {
            return ['items' => [], 'last_page' => null, 'current_page' => null];
        }

        $page = $this->pagedCollection('agenda', $query);

        return [
            'items' => $this->mapAgenda($page['items']),
            'last_page' => $page['last_page'],
            'current_page' => $page['current_page'],
        ];
    }

    /**
     * Invalidate every cached Humas response after the mirror is refreshed.
     */
    public function bumpCacheVersion(): void
    {
        $key = 'humas:cache_version';
        $ttl = 60 * 60 * 24 * 365 * 10;

        // Ensure the key exists, then increment atomically so concurrent sync
        // runs never overwrite each other with the same version.
        Cache::add($key, 1, $ttl);

        if (Cache::increment($key) === false) {
            Cache::forever($key, (int) Cache::get($key, 1) + 1);
        }
    }

    /**
     * Gallery items (publications that carry a cover image).
     *
     * @param  array<string, mixed>  $query
     * @return list<array{type:string, src:string, alt:string, caption:?string}>
     */
    public function gallery(array $query = []): array
    {
        $items = $this->remember('gallery:'.md5((string) json_encode($query)), fn (): array => $this->collection('galeri', $query));

        $mapped = array_map(fn (array $item): array => [
            'type' => 'image',
            'src' => (string) ($item['gambar_url'] ?? ''),
            'alt' => (string) ($item['judul_publikasi'] ?? ''),
            'caption' => $this->nullableString($item['jenis_publikasi'] ?? null),
        ], $items);

        return array_values(array_filter($mapped, fn (array $item): bool => $item['src'] !== ''));
    }

    /**
     * Surveys available for a unit (or all).
     *
     * @return list<array<string, mixed>>
     */
    public function surveys(?int $unitId = null): array
    {
        $query = $unitId !== null ? ['unit_id' => $unitId] : [];

        return $this->remember('surveys:'.md5((string) json_encode($query)), fn (): array => $this->collection('survei', $query));
    }

    /**
     * Send a community feedback (kritik/saran/keluhan/pertanyaan/apresiasi).
     *
     * @param  array<string, mixed>  $payload
     * @return array{ok:bool, message:string, reference:?string}
     */
    public function submitFeedback(array $payload): array
    {
        try {
            $response = $this->request()->post('/api/public/masukan', $payload);

            return [
                'ok' => $response->successful(),
                'message' => (string) ($response->json('message') ?? 'Masukan Anda telah kami terima.'),
                'reference' => $response->json('kode_referensi'),
            ];
        } catch (\Throwable $exception) {
            Log::warning('Humas feedback submission failed.', ['error' => $exception->getMessage()]);

            return ['ok' => false, 'message' => 'Maaf, masukan belum dapat dikirim. Silakan coba lagi nanti.', 'reference' => null];
        }
    }

    /**
     * Submit answers for a survey.
     *
     * @param  array<string, mixed>  $payload
     * @return array{ok:bool, message:string}
     */
    public function submitSurvey(int $id, array $payload): array
    {
        try {
            $response = $this->request()->post("/api/public/survei/{$id}/respon", $payload);

            return [
                'ok' => $response->successful(),
                'message' => (string) ($response->json('message') ?? 'Terima kasih, jawaban Anda telah kami terima.'),
            ];
        } catch (\Throwable $exception) {
            Log::warning('Humas survey submission failed.', ['error' => $exception->getMessage()]);

            return ['ok' => false, 'message' => 'Maaf, jawaban belum dapat dikirim. Silakan coba lagi nanti.'];
        }
    }

    public function enabled(): bool
    {
        return is_string(config('services.humas.base_url')) && config('services.humas.base_url') !== '';
    }

    /**
     * @param  list<array<string, mixed>>  $items
     * @return list<Post>
     */
    private function mapPublications(array $items): array
    {
        return array_map(fn (array $item): array => $this->mapPublication($item), $items);
    }

    /**
     * @param  list<array<string, mixed>>  $items
     * @return list<Agenda>
     */
    private function mapAgenda(array $items): array
    {
        return array_map(fn (array $item): array => [
            'id' => (int) ($item['id'] ?? 0),
            'title' => (string) ($item['nama_kegiatan'] ?? ''),
            'date' => $this->date($item['tanggal_mulai'] ?? null),
            'time' => $this->nullableString($item['waktu_kegiatan'] ?? null),
            'end_time' => null,
            'location' => $this->nullableString($item['lokasi_kegiatan'] ?? null),
            'unit' => $this->nullableString($item['label_unit'] ?? null),
            'description' => $this->excerpt($item['tujuan'] ?? ($item['deskripsi'] ?? null)),
        ], $items);
    }

    /**
     * @param  array<string, mixed>  $item
     * @return Post
     */
    private function mapPublication(array $item): array
    {
        $jenis = (string) ($item['jenis_publikasi'] ?? '');

        return [
            'id' => (int) ($item['id'] ?? 0),
            'slug' => (string) ($item['slug'] ?? ''),
            'category' => $jenis === 'Pengumuman' ? 'pengumuman' : 'berita',
            'title' => (string) ($item['judul_publikasi'] ?? ''),
            'unit' => $this->nullableString($item['label_unit'] ?? null),
            'date' => $this->date($item['published_at'] ?? null),
            'image' => $this->nullableString($item['gambar_url'] ?? null),
            'image_alt' => $this->nullableString($item['judul_publikasi'] ?? null),
            'excerpt' => $this->excerpt($item['isi_publikasi'] ?? null),
            'pinned' => false,
            'body' => (string) ($item['isi_publikasi'] ?? ''),
        ];
    }

    /**
     * Fetch a paginated collection endpoint and return its `data` list.
     *
     * @param  array<string, mixed>  $query
     * @return list<array<string, mixed>>
     */
    private function collection(string $resource, array $query = []): array
    {
        return $this->pagedCollection($resource, $query)['items'];
    }

    /**
     * Fetch a paginated collection endpoint, preserving Laravel paginator
     * metadata when Humas wraps the list in a paginator envelope.
     *
     * @param  array<string, mixed>  $query
     * @return array{items: list<array<string, mixed>>, last_page: int|null, current_page: int|null}
     */
    private function pagedCollection(string $resource, array $query = []): array
    {
        $response = $this->request()->get('/api/public/'.$resource, $query);

        if ($response->failed()) {
            throw new \RuntimeException("Humas request failed for [{$resource}]: ".$response->status());
        }

        $data = $response->json('data');

        if (! is_array($data)) {
            throw new \RuntimeException("Humas returned no data for [{$resource}].");
        }

        // Paginated endpoints wrap the list in a Laravel paginator object
        // (`data.data`), while simple endpoints return a plain list.
        if (isset($data['data']) && is_array($data['data'])) {
            /** @var list<array<string, mixed>> $inner */
            $inner = array_values(array_filter($data['data'], 'is_array'));

            return [
                'items' => $inner,
                'last_page' => isset($data['last_page']) && is_numeric($data['last_page']) ? (int) $data['last_page'] : null,
                'current_page' => isset($data['current_page']) && is_numeric($data['current_page']) ? (int) $data['current_page'] : null,
            ];
        }

        if (array_is_list($data)) {
            /** @var list<array<string, mixed>> $data */
            return [
                'items' => array_values(array_filter($data, 'is_array')),
                'last_page' => null,
                'current_page' => null,
            ];
        }

        /** @var array<string, mixed> $data */
        return ['items' => [$data], 'last_page' => null, 'current_page' => null];
    }

    /**
     * Fetch a single resource and return its `data` object (or empty array).
     *
     * @return array<string, mixed>
     */
    private function single(string $resource): array
    {
        $response = $this->request()->get('/api/public/'.$resource);

        if ($response->failed()) {
            throw new \RuntimeException("Humas request failed for [{$resource}]: ".$response->status());
        }

        $data = $response->json('data');

        if (! is_array($data)) {
            return [];
        }

        if (array_is_list($data)) {
            $first = $data[0] ?? null;

            return is_array($first) ? $first : [];
        }

        return $data;
    }

    /**
     * Cached list; empty when Humas is disabled or unavailable.
     *
     * @param  callable(): list<array<string, mixed>>  $callback
     * @return list<array<string, mixed>>
     */
    private function remember(string $key, callable $callback): array
    {
        if (! $this->enabled()) {
            return [];
        }

        $ttl = (int) config('services.humas.cache_ttl');
        $version = (int) Cache::get('humas:cache_version', 1);

        // Cache failures briefly too, so an outage does not turn every render
        // into a fresh stack of timeouts.
        return Cache::remember("humas:v{$version}:{$key}", $ttl, function () use ($callback, $key): array {
            try {
                return $callback();
            } catch (\Throwable $exception) {
                Log::warning('Humas data unavailable.', ['resource' => $key, 'error' => $exception->getMessage()]);

                return [];
            }
        });
    }

    private function request(): PendingRequest
    {
        return Http::baseUrl(rtrim((string) config('services.humas.internal_url'), '/'))
            ->acceptJson()
            ->timeout((int) config('services.humas.timeout'))
            ->retry(2, 200, throw: false);
    }

    private function date(mixed $value): ?string
    {
        if (! is_string($value) || trim($value) === '') {
            return null;
        }

        try {
            return Carbon::parse($value)->toDateString();
        } catch (\Throwable) {
            return null;
        }
    }

    private function excerpt(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $text = trim(strip_tags($value));

        return $text === '' ? null : Str::limit($text, 180);
    }

    private function nullableString(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $value = trim($value);

        return $value === '' ? null : $value;
    }
}

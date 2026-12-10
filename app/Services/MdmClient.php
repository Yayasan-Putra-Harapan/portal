<?php

namespace App\Services;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Read-only client for the yayasan Master Data Management (MDM) REST API.
 *
 * Every call is cached and never throws: when MDM is unreachable the portal
 * falls back to the static content in resources/js/data/portal.ts instead of
 * showing a broken page.
 *
 * @phpstan-type Unit array{id:int, kode:string, nama:string, jenjang:string, alamat:?string, telepon:?string, email:?string, kepala_sekolah:?string, total_siswa:int, total_karyawan:int}
 * @phpstan-type Ekstrakurikuler array{id:int, nama:string, unit:?string, kategori:string, kuota:?int, deskripsi:?string}
 * @phpstan-type Bangunan array{id:int, nama:string, unit:?string, lantai:int, luas:?float, total_ruang:int}
 */
class MdmClient
{
    /**
     * Active education units ordered by level.
     *
     * @return list<array<string, mixed>>
     */
    public function units(): array
    {
        $units = $this->remember('units', fn () => $this->collection('units'));

        return array_values(array_filter(
            array_map(fn (array $unit): array => [
                'id' => (int) $unit['id'],
                'kode' => (string) $unit['kode_unit'],
                'nama' => (string) $unit['nama_unit'],
                'jenjang' => (string) $unit['jenjang'],
                'alamat' => $this->nullableString($unit['alamat'] ?? null),
                'telepon' => $this->nullableString($unit['telepon'] ?? null),
                'email' => $this->nullableString($unit['email'] ?? null),
                'kepala_sekolah' => $this->nullableString($unit['kepala_sekolah'] ?? null),
            ], $units),
            fn (array $unit): bool => $unit['nama'] !== '',
        ));
    }

    /**
     * Active extracurriculars, optionally filtered by unit code.
     *
     * @return list<array<string, mixed>>
     */
    public function ekstrakurikuler(?string $unitCode = null): array
    {
        $items = $this->remember('ekstrakurikuler', fn () => $this->collection('ekstrakurikuler', ['per_page' => 200]));

        $mapped = array_values(array_filter(
            array_map(fn (array $item): array => [
                'id' => (int) $item['id'],
                'nama' => (string) $item['nama_ekskul'],
                'unit' => $this->nullableString($item['unit']['kode_unit'] ?? null),
                'unit_nama' => $this->nullableString($item['unit']['nama_unit'] ?? null),
                'kategori' => (string) ($item['kategori'] ?? ''),
                'kuota' => isset($item['kuota_default']) ? (int) $item['kuota_default'] : null,
                'deskripsi' => $this->nullableString($item['deskripsi'] ?? null),
            ], $items),
            fn (array $item): bool => $item['nama'] !== '',
        ));

        if ($unitCode === null) {
            return $mapped;
        }

        return array_values(array_filter(
            $mapped,
            fn (array $item): bool => $item['unit'] === $unitCode,
        ));
    }

    /**
     * Campus buildings with their room totals.
     *
     * @return list<array<string, mixed>>
     */
    public function bangunan(): array
    {
        $items = $this->remember('bangunan', fn () => $this->collection('bangunan', ['per_page' => 100]));

        $buildings = array_map(fn (array $item): array => [
            'id' => (int) $item['id'],
            'nama' => (string) $item['nama_bangunan'],
            'unit' => $this->nullableString($item['unit']['kode_unit'] ?? null),
            'lantai' => (int) ($item['jumlah_lantai'] ?? 0),
            'luas' => isset($item['luas']) ? (float) $item['luas'] : null,
            'total_ruang' => (int) ($item['total_ruang'] ?? 0),
        ], $items);

        usort($buildings, fn (array $a, array $b): int => $b['luas'] <=> $a['luas']);

        return $buildings;
    }

    /**
     * Aggregate facility summary used by the public pages. Returns null when
     * MDM is unavailable so the UI can hide the section instead of showing
     * zeroes.
     *
     * @return array{bangunan:int, ruang:int, luas:int, lantai:int, laboratorium:int, kelas:int}|null
     */
    public function facilitySummary(): ?array
    {
        $buildings = $this->bangunan();

        if ($buildings === []) {
            return null;
        }

        $rooms = $this->remember('ruang', fn () => $this->collection('ruang', ['per_page' => 200]));

        $byFunction = [];
        foreach ($rooms as $room) {
            $function = (string) ($room['fungsi'] ?? 'lainnya');
            $byFunction[$function] = ($byFunction[$function] ?? 0) + 1;
        }

        return [
            'bangunan' => count($buildings),
            'ruang' => count($rooms),
            'luas' => (int) array_sum(array_map(fn (array $b): float => (float) ($b['luas'] ?? 0), $buildings)),
            'lantai' => (int) array_sum(array_column($buildings, 'lantai')),
            'laboratorium' => $byFunction['laboratorium'] ?? 0,
            'kelas' => $byFunction['kelas'] ?? 0,
        ];
    }

    public function enabled(): bool
    {
        return (string) config('services.mdm.token') !== '';
    }

    /**
     * Fetch a paginated collection endpoint and return its `data` array.
     *
     * @param  array<string, mixed>  $query
     * @return list<array<string, mixed>>
     */
    private function collection(string $resource, array $query = []): array
    {
        $response = $this->request()->get('/api/v1/'.$resource, $query);

        if ($response->failed()) {
            throw new \RuntimeException("MDM request failed for [{$resource}]: ".$response->status());
        }

        $data = $response->json('data');

        if (! is_array($data)) {
            throw new \RuntimeException("MDM returned no data for [{$resource}].");
        }

        /** @var list<array<string, mixed>> $data */
        return array_values(array_filter($data, 'is_array'));
    }

    /**
     * @param  callable(): list<array<string, mixed>>  $callback
     * @return list<array<string, mixed>>
     */
    private function remember(string $key, callable $callback): array
    {
        if (! $this->enabled()) {
            return [];
        }

        $ttl = (int) config('services.mdm.cache_ttl');

        // Cache the failure result briefly too, so an outage does not turn
        // every page render into a fresh stack of timeouts.
        return Cache::remember("mdm:{$key}", $ttl, function () use ($callback, $key): array {
            try {
                return $callback();
            } catch (\Throwable $exception) {
                Log::warning('MDM data unavailable, falling back to static content.', [
                    'resource' => $key,
                    'error' => $exception->getMessage(),
                ]);

                return [];
            }
        });
    }

    private function request(): PendingRequest
    {
        return Http::baseUrl(rtrim((string) config('services.mdm.internal_url'), '/'))
            ->acceptJson()
            ->withToken((string) config('services.mdm.token'))
            ->timeout((int) config('services.mdm.timeout'))
            ->retry(2, 200, throw: false);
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

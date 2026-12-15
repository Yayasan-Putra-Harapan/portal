<?php

namespace Tests\Feature\Humas;

use App\Services\HumasClient;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class HumasClientTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        Cache::flush();

        config([
            'services.humas.base_url' => 'https://api-humas.test',
            'services.humas.internal_url' => 'https://api-humas.test',
            'services.humas.cache_ttl' => 300,
        ]);
    }

    public function test_unwraps_paginated_publication_list(): void
    {
        Http::fake([
            'api-humas.test/api/public/publikasi*' => Http::response([
                'status' => 'success',
                'data' => [
                    'current_page' => 1,
                    'data' => [[
                        'id' => 4,
                        'slug' => 'dari-paginator',
                        'judul_publikasi' => 'Dari Paginator',
                        'isi_publikasi' => 'Isi.',
                        'jenis_publikasi' => 'Berita',
                        'gambar_url' => null,
                        'published_at' => '2026-12-14T07:03:05+00:00',
                    ]],
                    'total' => 1,
                ],
            ], 200),
        ]);

        $rows = app(HumasClient::class)->publications();

        $this->assertCount(1, $rows);
        $this->assertSame('Dari Paginator', $rows[0]['title']);
        $this->assertSame('berita', $rows[0]['category']);
    }

    public function test_maps_publications_to_portal_shape(): void
    {
        Http::fake([
            'api-humas.test/api/public/publikasi*' => Http::response([
                'status' => 'success',
                'data' => [[
                    'id' => 7,
                    'slug' => 'open-house',
                    'judul_publikasi' => 'Open House',
                    'isi_publikasi' => '<p>Isi berita kegiatan.</p>',
                    'jenis_publikasi' => 'Kegiatan',
                    'gambar_url' => 'https://cdn.example.com/x.jpg',
                    'published_at' => '2026-11-17T08:00:00Z',
                    'penulis' => 'Humas',
                ]],
            ], 200),
        ]);

        $rows = app(HumasClient::class)->publications();

        $this->assertCount(1, $rows);
        $this->assertSame('Open House', $rows[0]['title']);
        $this->assertSame('open-house', $rows[0]['slug']);
        $this->assertSame('berita', $rows[0]['category']);
        $this->assertSame('https://cdn.example.com/x.jpg', $rows[0]['image']);
        $this->assertSame('2026-11-17', $rows[0]['date']);
        $this->assertStringContainsString('Isi berita', (string) $rows[0]['body']);
    }

    public function test_marks_pengumuman_category(): void
    {
        Http::fake([
            'api-humas.test/api/public/publikasi*' => Http::response([
                'status' => 'success',
                'data' => [[
                    'id' => 8,
                    'slug' => 'libur',
                    'judul_publikasi' => 'Libur Semester',
                    'isi_publikasi' => '<p>Libur.</p>',
                    'jenis_publikasi' => 'Pengumuman',
                    'gambar_url' => null,
                    'published_at' => '2026-12-18',
                ]],
            ], 200),
        ]);

        $rows = app(HumasClient::class)->publications();

        $this->assertSame('pengumuman', $rows[0]['category']);
        $this->assertNull($rows[0]['image']);
    }

    public function test_maps_agenda_fields(): void
    {
        Http::fake([
            'api-humas.test/api/public/agenda*' => Http::response([
                'status' => 'success',
                'data' => [[
                    'id' => 12,
                    'nama_kegiatan' => 'Open House PAUD dan SD',
                    'tujuan' => 'Kunjungan kelas, perkenalan guru, dan tanya jawab.',
                    'tanggal_mulai' => '2026-11-17',
                    'waktu_kegiatan' => '08.00',
                    'lokasi_kegiatan' => 'Kompleks Yayasan Putra Harapan',
                    'label_unit' => 'PAUD & SD',
                ]],
            ], 200),
        ]);

        $rows = app(HumasClient::class)->agenda();

        $this->assertSame('Open House PAUD dan SD', $rows[0]['title']);
        $this->assertSame('2026-11-17', $rows[0]['date']);
        $this->assertSame('08.00', $rows[0]['time']);
        $this->assertSame('Kompleks Yayasan Putra Harapan', $rows[0]['location']);
        $this->assertSame('PAUD & SD', $rows[0]['unit']);
    }

    public function test_gallery_drops_items_without_image(): void
    {
        Http::fake([
            'api-humas.test/api/public/galeri*' => Http::response([
                'status' => 'success',
                'data' => [
                    ['judul_publikasi' => 'Ada foto', 'gambar_url' => 'https://cdn/a.jpg', 'jenis_publikasi' => 'Kegiatan'],
                    ['judul_publikasi' => 'Tanpa foto', 'gambar_url' => null],
                ],
            ], 200),
        ]);

        $rows = app(HumasClient::class)->gallery();

        $this->assertCount(1, $rows);
        $this->assertSame('https://cdn/a.jpg', $rows[0]['src']);
        $this->assertSame('image', $rows[0]['type']);
    }

    public function test_maps_units(): void
    {
        Http::fake([
            'api-humas.test/api/public/units*' => Http::response([
                'status' => 'success',
                'data' => [
                    ['id' => 1, 'kode_unit' => 'PG', 'nama_unit' => 'Playgroup Putra Harapan', 'jenjang' => 'PG'],
                ],
            ], 200),
        ]);

        $rows = app(HumasClient::class)->units();

        $this->assertSame('PG', $rows[0]['kode']);
        $this->assertSame('Playgroup Putra Harapan', $rows[0]['nama']);
    }

    public function test_submit_feedback_posts_and_returns_reference(): void
    {
        Http::fake([
            'api-humas.test/api/public/masukan' => Http::response([
                'status' => 'success',
                'message' => 'Terima kasih, kritik/masukan Anda telah kami terima.',
                'kode_referensi' => 'MAS-00012',
            ], 201),
        ]);

        $result = app(HumasClient::class)->submitFeedback([
            'nama_pengirim' => 'Bapak Ahmad',
            'jenis_masukan' => 'Saran',
            'judul_masukan' => 'Kunjungan',
            'isi_masukan' => 'Bisakah dibuka hari Sabtu?',
        ]);

        $this->assertTrue($result['ok']);
        $this->assertSame('MAS-00012', $result['reference']);
        Http::assertSent(fn ($request): bool => $request->url() === 'https://api-humas.test/api/public/masukan'
            && $request['jenis_masukan'] === 'Saran');
    }

    public function test_returns_empty_when_disabled(): void
    {
        config(['services.humas.base_url' => '']);

        $this->assertSame([], app(HumasClient::class)->publications());
        $this->assertFalse(app(HumasClient::class)->enabled());
    }

    public function test_returns_empty_when_api_fails(): void
    {
        Http::fake([
            'api-humas.test/api/public/publikasi*' => Http::response(['message' => 'boom'], 500),
        ]);

        $this->assertSame([], app(HumasClient::class)->publications());
    }
}

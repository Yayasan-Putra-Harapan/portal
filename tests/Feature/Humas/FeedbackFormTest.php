<?php

namespace Tests\Feature\Humas;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class FeedbackFormTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Cache::flush();

        config([
            'services.humas.base_url' => 'https://api-humas.test',
            'services.humas.internal_url' => 'https://api-humas.test',
        ]);

        Http::fake([
            'api-humas.test/api/public/units*' => Http::response([
                'status' => 'success',
                'data' => [
                    ['id' => 4, 'kode_unit' => 'SMP', 'nama_unit' => 'SMP Putra Harapan', 'jenjang' => 'SMP'],
                ],
            ], 200),
            'api-humas.test/api/public/masukan' => Http::response([
                'status' => 'success',
                'message' => 'Terima kasih, kritik/masukan Anda telah kami terima.',
                'kode_referensi' => 'MAS-00012',
            ], 201),
        ]);
    }

    public function test_feedback_form_renders(): void
    {
        $this->get(route('public.feedback.show'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('public/feedback')
                ->where('jenis', ['Kritik', 'Saran', 'Keluhan', 'Pertanyaan', 'Apresiasi']));
    }

    public function test_store_forwards_feedback_to_humas(): void
    {
        $this->post(route('public.feedback.store'), [
            'nama_pengirim' => 'Bapak Ahmad Fauzi',
            'kontak_pengirim' => '081234567890',
            'unit_id' => 4,
            'jenis_masukan' => 'Saran',
            'judul_masukan' => 'Jadwal Kunjungan',
            'isi_masukan' => 'Apakah bisa dibuka sesi kunjungan hari Sabtu pagi?',
        ])->assertRedirect();

        Http::assertSent(fn ($request): bool => $request->url() === 'https://api-humas.test/api/public/masukan'
            && $request['jenis_masukan'] === 'Saran'
            && $request['unit_id'] === 4);
    }

    public function test_store_validates_required_fields(): void
    {
        $this->post(route('public.feedback.store'), [
            'jenis_masukan' => 'Tidak Valid',
        ])->assertSessionHasErrors(['nama_pengirim', 'jenis_masukan', 'judul_masukan', 'isi_masukan']);
    }
}

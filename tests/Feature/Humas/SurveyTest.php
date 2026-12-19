<?php

namespace Tests\Feature\Humas;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class SurveyTest extends TestCase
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
            'api-humas.test/api/public/survei/5/respon' => Http::response([
                'status' => 'success',
                'message' => 'Terima kasih, jawaban Anda telah kami terima.',
            ], 201),
            'api-humas.test/api/public/survei*' => Http::response([
                'status' => 'success',
                'data' => [[
                    'id' => 5,
                    'judul' => 'Survei Layanan',
                    'pertanyaan' => [
                        ['id' => 'q1', 'teks' => 'Kepuasan layanan', 'tipe' => 'rating'],
                        ['id' => 'q2', 'teks' => 'Saran perbaikan', 'tipe' => 'teks'],
                    ],
                ]],
            ], 200),
        ]);
    }

    public function test_survey_index_lists_active_surveys(): void
    {
        $this->get(route('public.survey.index'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('public/survey-index')
                ->where('surveys.0.id', 5)
                ->where('surveys.0.title', 'Survei Layanan'));
    }

    public function test_survey_show_lists_questions(): void
    {
        $this->get(route('public.survey.show', ['id' => 5]))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('public/survey-show')
                ->where('survey.id', 5)
                ->has('survey.questions', 2)
                ->where('survey.questions.0.key', 'q1')
                ->where('survey.questions.0.label', 'Kepuasan layanan')
                ->where('survey.questions.0.type', 'rating'));
    }

    public function test_survey_show_404_when_missing(): void
    {
        $this->get(route('public.survey.show', ['id' => 999]))->assertNotFound();
    }

    public function test_submit_rejects_anonymous_name(): void
    {
        $this->post(route('public.survey.submit', ['id' => 5]), [
            'nama_responden' => 'Anonim',
            'jawaban' => ['q1' => 5, 'q2' => 'Bagus'],
        ])->assertSessionHasErrors('nama_responden');
    }

    public function test_submit_forwards_answers_to_humas(): void
    {
        $this->post(route('public.survey.submit', ['id' => 5]), [
            'nama_responden' => 'Ibu Sari Wulandari',
            'peran_responden' => 'Wali Murid',
            'jawaban' => ['q1' => 5, 'q2' => 'Pelayanan sudah ramah.'],
        ])->assertRedirect();

        Http::assertSent(fn ($request): bool => $request->url() === 'https://api-humas.test/api/public/survei/5/respon'
            && $request['nama_responden'] === 'Ibu Sari Wulandari'
            && $request['jawaban']['q1'] === 5);
    }
}

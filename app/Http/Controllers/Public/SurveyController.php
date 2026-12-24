<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Services\HumasClient;
use App\Services\SeoService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class SurveyController extends Controller
{
    public function __construct(
        private readonly HumasClient $humas,
        private readonly SeoService $seo,
    ) {}

    public function index(Request $request): Response
    {
        $unitId = is_numeric($request->query('unit_id')) ? (int) $request->query('unit_id') : null;

        $surveys = array_map(fn (array $survey): array => [
            'id' => (int) ($survey['id'] ?? 0),
            'title' => (string) ($survey['judul'] ?? $survey['nama'] ?? 'Survei'),
            'description' => $survey['deskripsi'] ?? null,
            'questions' => count($this->questions($survey)),
        ], $this->humas->surveys($unitId));

        return Inertia::render('public/survey-index', [
            'surveys' => $surveys,
        ]);
    }

    public function show(int $id): Response
    {
        $survey = $this->findSurvey($id);

        abort_if($survey === null, 404);

        $title = (string) ($survey['judul'] ?? $survey['nama'] ?? 'Survei');

        return Inertia::render('public/survey-show', [
            'head' => $this->seo->tags(
                title: $title,
                description: Str::limit(Str::squish(strip_tags((string) ($survey['deskripsi'] ?? ''))) ?: 'Survei layanan Yayasan Putra Harapan Purwokerto.', 200),
                canonical: route('public.survey.show', $id),
            ),
            'survey' => [
                'id' => $id,
                'title' => $title,
                'description' => $survey['deskripsi'] ?? null,
                'questions' => $this->questions($survey),
            ],
        ]);
    }

    public function submit(Request $request, int $id): RedirectResponse
    {
        $data = $request->validate([
            'nama_responden' => ['required', 'string', 'min:3', 'max:150', function (string $attribute, mixed $value, \Closure $fail): void {
                if (in_array(mb_strtolower(trim((string) $value)), ['anonim', '-', 'n/a'], true)) {
                    $fail('Mohon isi nama lengkap Anda.');
                }
            }],
            'peran_responden' => ['nullable', 'string', 'max:120'],
            'kontak_responden' => ['nullable', 'string', 'max:120'],
            'jawaban' => ['required', 'array', 'min:1'],
            'jawaban.*' => ['nullable'],
        ]);

        $jawaban = [];

        foreach ($data['jawaban'] as $key => $value) {
            $jawaban[$key] = is_numeric($value) ? (int) $value : $value;
        }

        $result = $this->humas->submitSurvey($id, [
            'nama_responden' => $data['nama_responden'],
            'peran_responden' => $data['peran_responden'] ?? null,
            'kontak_responden' => $data['kontak_responden'] ?? null,
            'jawaban' => $jawaban,
        ]);

        Inertia::flash('toast', [
            'type' => $result['ok'] ? 'success' : 'error',
            'message' => $result['message'],
        ]);

        return $result['ok'] ? back() : back()->withInput();
    }

    /**
     * Locate a survey by id from the public list endpoint.
     *
     * @return array<string, mixed>|null
     */
    private function findSurvey(int $id): ?array
    {
        foreach ($this->humas->surveys() as $survey) {
            if ((int) ($survey['id'] ?? 0) === $id) {
                return $survey;
            }
        }

        return null;
    }

    /**
     * Normalise the survey question list into a stable shape for the frontend.
     *
     * @param  array<string, mixed>  $survey
     * @return array<int, array{key:string, label:string, type:string}>
     */
    private function questions(array $survey): array
    {
        $raw = $survey['pertanyaan'] ?? $survey['questions'] ?? [];

        if (! is_array($raw)) {
            return [];
        }

        $questions = [];

        foreach (array_values($raw) as $index => $question) {
            if (! is_array($question)) {
                continue;
            }

            $questions[] = [
                'key' => (string) ($question['id'] ?? $question['kode'] ?? 'q'.($index + 1)),
                'label' => (string) ($question['teks'] ?? $question['pertanyaan'] ?? $question['label'] ?? $question['question'] ?? ''),
                'type' => strtolower((string) ($question['tipe'] ?? $question['type'] ?? 'teks')),
            ];
        }

        return $questions;
    }
}

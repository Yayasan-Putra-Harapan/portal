<?php

namespace Database\Seeders;

use App\Models\Faq;
use App\Models\Program;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\File;
use RuntimeException;

/**
 * Knowledge base for the RAG evaluation. The long documents contain sample
 * fees and rules, not official ones, so this only runs in the evaluation
 * environment and never through DatabaseSeeder.
 */
class RagEvaluationSeeder extends Seeder
{
    use WithoutModelEvents;

    public const CONTENT_DIR = 'tests/rag_evaluation/konten';

    /** @var array<string, array{title: string, unit: string, level: string}> */
    private const DOCUMENTS = [
        'pedoman-penerimaan-murid-baru' => ['title' => 'Pedoman Penerimaan Murid Baru 2027/2028', 'unit' => 'Yayasan', 'level' => 'yayasan'],
        'tata-tertib-siswa' => ['title' => 'Tata Tertib Siswa dan Asrama', 'unit' => 'Yayasan', 'level' => 'yayasan'],
        'kurikulum-pendidikan' => ['title' => 'Kurikulum Pendidikan PAUD, SD, SMP, dan SMA', 'unit' => 'Yayasan', 'level' => 'yayasan'],
    ];

    /** @var array<string, array{title: string, body: string}> */
    private const FAQS = [
        'faq-cicilan-uang-pangkal' => [
            'title' => 'Apakah uang pangkal dapat dicicil?',
            'body' => 'Uang pangkal dapat dicicil paling banyak tiga kali dalam waktu enam bulan. Permohonan cicilan disampaikan kepada bagian keuangan saat daftar ulang.',
        ],
        'faq-pindahan' => [
            'title' => 'Apakah sekolah menerima siswa pindahan?',
            'body' => 'Siswa pindahan diterima selama kuota kelas masih tersedia. Orang tua membawa rapor terakhir dan surat pindah dari sekolah asal.',
        ],
        'faq-antar-jemput' => [
            'title' => 'Apakah tersedia layanan antar jemput?',
            'body' => 'Layanan antar jemput tersedia untuk siswa PAUD dan SD di wilayah Purwokerto. Rute dan biaya mengikuti jarak rumah siswa.',
        ],
    ];

    public function run(): void
    {
        if (! config('rag.evaluation')) {
            throw new RuntimeException('Konten uji hanya boleh diisi pada lingkungan evaluasi (RAG_EVALUATION=true).');
        }

        $this->call(PortalContentSeeder::class);

        $sortOrder = 100;

        foreach (self::DOCUMENTS as $slug => $document) {
            Program::updateOrCreate(['slug' => $slug], [
                ...$document,
                ...$this->publishedAttributes(File::get(base_path(self::CONTENT_DIR."/{$slug}.txt"))),
                'sort_order' => $sortOrder++,
            ]);
        }

        foreach (self::FAQS as $slug => $faq) {
            Faq::updateOrCreate(['slug' => $slug], [
                'title' => $faq['title'],
                ...$this->publishedAttributes($faq['body']),
            ]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function publishedAttributes(string $text): array
    {
        $paragraphs = preg_split('/\R{2,}/', trim($text)) ?: [];

        return [
            'excerpt' => str($paragraphs[0] ?? '')->limit(120)->value(),
            'body' => collect($paragraphs)
                ->map(fn (string $paragraph): string => '<p>'.e(trim($paragraph)).'</p>')
                ->implode("\n"),
            'is_published' => true,
            'published_at' => now(),
            'indexing_status' => 'pending',
        ];
    }
}

# TECHNICAL IMPLEMENTATION BLUEPRINT (LARAVEL + INERTIA + RAG)

Dokumen ini berisi panduan struktur direktori, konfigurasi `.env`, dan kerangka kode (_boilerplate_) untuk mempercepat tahap **Implementasi Sistem**.

---

## 1. Struktur Direktori Proyek (Target Architecture)

```text
├── app/
│   ├── Http/
│   │   └── Controllers/
│   │       ├── Admin/
│   │       │   ├── ContentController.php       # CRUD CMS & Trigger Queue
│   │       │   └── TelemetryController.php     # Ekspor log latensi untuk Bab 4
│   │       ├── PublicPortalController.php      # Landing Page, Berita, Profil
│   │       └── ChatbotController.php           # Endpoint tanya jawab RAG
│   ├── Jobs/
│   │   ├── SyncContentVectorJob.php            # Background job untuk Create/Update
│   │   └── DeleteContentVectorJob.php          # Background job untuk Delete
│   ├── Models/
│   │   ├── Content.php
│   │   ├── ContentVector.php
│   │   └── RagTelemetryLog.php
│   └── Services/
│       └── Rag/
│           ├── TextChunkerService.php          # Logika Dynamic Chunking & Overlap
│           ├── EmbeddingService.php            # Wrapper Prism PHP -> Gemini Embedding
│           ├── QdrantVectorService.php         # HTTP Client ke Qdrant REST API
│           └── RagOrchestratorService.php      # Pipeline Retrieval & Groq Generation
├── config/
│   └── rag.php                                 # Konfigurasi parameter eksperimen RAG
├── resources/
│   └── js/
│       ├── Components/
│       │   └── ChatbotWidget.jsx               # Floating Widget Chatbot Interaktif
│       └── Pages/
│           ├── Public/                         # Halaman Landing Page, Profil, Berita
│           └── Admin/                          # Dashboard CMS & Tabel Status Vector
└── tests/
    └── rag_evaluation/                         # Script pengujian RAGAS & k6
```

---

## 2. Konfigurasi Environment (`.env` & `config/rag.php`)

Tambahkan variabel berikut pada file `.env` proyek Laravel Anda:

```env
QUEUE_CONNECTION=database

# Konfigurasi AI & Vector Database
GEMINI_API_KEY=your_google_gemini_api_key
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=llama-3.3-70b-versatile

QDRANT_HOST=http://localhost:6333
QDRANT_API_KEY=
QDRANT_COLLECTION=yayasan_knowledge_base
QDRANT_VECTOR_DIMENSION=768

# Parameter Eksperimen RAG (Memudahkan pengujian Rumusan Masalah 3)
RAG_CHUNK_SIZE=500
RAG_CHUNK_OVERLAP=50
RAG_TOP_K=3
RAG_SIMILARITY_THRESHOLD=0.35
```

Buat file `config/rag.php` agar mudah diubah saat pengujian variasi parameter:

```php
<?php

return [
    'chunk_size' => env('RAG_CHUNK_SIZE', 500),
    'chunk_overlap' => env('RAG_CHUNK_OVERLAP', 50),
    'top_k' => env('RAG_TOP_K', 3),
    'similarity_threshold' => env('RAG_SIMILARITY_THRESHOLD', 0.35),
    'qdrant' => [
        'host' => env('QDRANT_HOST', 'http://localhost:6333'),
        'api_key' => env('QDRANT_API_KEY', ''),
        'collection' => env('QDRANT_COLLECTION', 'yayasan_knowledge_base'),
        'dimension' => env('QDRANT_VECTOR_DIMENSION', 768),
    ],
];
```

---

## 3. Kerangka Kode Inti (Core Services Blueprint)

### A. `app/Services/Rag/TextChunkerService.php`

Layanan untuk membersihkan teks dan melakukan _dynamic chunking_ berbasis estimasi token kata Bahasa Indonesia:

```php
<?php

namespace App\Services\Rag;

class TextChunkerService
{
    /**
     * Membersihkan HTML dan menormalisasi whitespace
     */
    public function preprocess(string $title, string $category, string $htmlBody): string
    {
        $cleanBody = strip_tags($htmlBody);
        $cleanBody = html_entity_decode($cleanBody, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $cleanBody = preg_replace('/\s+/', ' ', trim($cleanBody));

        return "Kategori: " . strtoupper($category) . "\nJudul: {$title}\nIsi Informasi: {$cleanBody}";
    }

    /**
     * Memecah teks menjadi chunk berdasarkan target ukuran token dan overlap
     * Catatan: 1 kata Bahasa Indonesia rata-rata setara ~1.3 token
     */
    public function chunkText(string $text, int $chunkSizeTokens = 500, int $overlapTokens = 50): array
    {
        $words = explode(' ', $text);
        $wordsPerChunk = (int) max(1, round($chunkSizeTokens / 1.3));
        $overlapWords = (int) max(0, round($overlapTokens / 1.3));
        $step = max(1, $wordsPerChunk - $overlapWords);

        $chunks = [];
        $totalWords = count($words);

        for ($i = 0; $i < $totalWords; $i += $step) {
            $slice = array_slice($words, $i, $wordsPerChunk);
            if (empty($slice)) {
                break;
            }
            $chunkString = implode(' ', $slice);
            $chunks[] = [
                'text' => $chunkString,
                'estimated_tokens' => (int) round(count($slice) * 1.3),
            ];

            if ($i + $wordsPerChunk >= $totalWords) {
                break;
            }
        }

        return $chunks;
    }
}
```

### B. `app/Services/Rag/QdrantVectorService.php`

Layanan komunikasi langsung ke REST API Qdrant menggunakan `Http` client bawaan Laravel (tanpa perlu ketergantungan library eksternal yang berat):

```php
<?php

namespace App\Services\Rag;

use Illuminate\Support\Facades\Http;

class QdrantVectorService
{
    protected string $baseUrl;
    protected string $collection;
    protected ?string $apiKey;

    public function __construct()
    {
        $this->baseUrl = rtrim(config('rag.qdrant.host'), '/');
        $this->collection = config('rag.qdrant.collection');
        $this->apiKey = config('rag.qdrant.api_key');
    }

    protected function client()
    {
        $req = Http::timeout(15);
        if (!empty($this->apiKey)) {
            $req->withHeaders(['api-key' => $this->apiKey]);
        }
        return $req;
    }

    /**
     * Inisialisasi Collection di Qdrant dengan Cosine Similarity
     */
    public function ensureCollectionExists(int $dimension = 768): void
    {
        $check = $this->client()->get("{$this->baseUrl}/collections/{$this->collection}");
        if ($check->notFound()) {
            $this->client()->put("{$this->baseUrl}/collections/{$this->collection}", [
                'vectors' => [
                    'size' => $dimension,
                    'distance' => 'Cosine',
                ],
            ]);
        }
    }

    /**
     * Upsert kumpulan titik vektor (Points)
     */
    public function upsertPoints(array $points): bool
    {
        $response = $this->client()->put(
            "{$this->baseUrl}/collections/{$this->collection}/points?wait=true",
            ['points' => $points]
        );
        return $response->successful();
    }

    /**
     * Hapus vektor lama milik content_id tertentu (Mencegah Orphan Vectors)
     */
    public function deleteByContentId(int $contentId): bool
    {
        $response = $this->client()->post(
            "{$this->baseUrl}/collections/{$this->collection}/points/delete?wait=true",
            [
                'filter' => [
                    'must' => [
                        [
                            'key' => 'content_id',
                            'match' => ['value' => $contentId],
                        ],
                    ],
                ],
            ]
        );
        return $response->successful();
    }

    /**
     * Cari Top-K chunk terdekat dengan Cosine Similarity
     */
    public function searchTopK(array $queryVector, int $topK = 3): array
    {
        $response = $this->client()->post(
            "{$this->baseUrl}/collections/{$this->collection}/points/search",
            [
                'vector' => $queryVector,
                'limit' => $topK,
                'with_payload' => true,
            ]
        );

        return $response->json('result') ?? [];
    }
}
```

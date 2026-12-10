# SOFTWARE REQUIREMENTS SPECIFICATION (SRS) & SYSTEM DESIGN

Dokumen ini merupakan panduan teknis untuk tahap **Analisis Kebutuhan** dan **Perancangan Sistem** (Bab 3.4.1 & 3.4.2).

---

## 1. Spesifikasi Kebutuhan Fungsional (Functional Requirements)

| Kode      | Modul     | Deskripsi Kebutuhan                                                                                                                         | Prioritas |
| :-------- | :-------- | :------------------------------------------------------------------------------------------------------------------------------------------ | :-------: |
| **FR-01** | Auth      | Admin dapat melakukan _login_ dan _logout_ untuk mengakses Dashboard CMS.                                                                   |  Tinggi   |
| **FR-02** | CMS       | Admin dapat mengelola (Create, Read, Update, Delete) konten dengan kategori: `profil`, `program`, `berita`, dan `pengumuman`.               |  Tinggi   |
| **FR-03** | CMS       | Setiap konten yang disimpan otomatis mengubah status indeks menjadi `pending` dan mengirim _Job_ ke Laravel Queue.                          |  Tinggi   |
| **FR-04** | Pipeline  | Sistem membersihkan tag HTML dan menormalisasi teks sebelum melakukan _chunking_.                                                           |  Tinggi   |
| **FR-05** | Pipeline  | Sistem memecah teks menjadi _chunk_ berdasarkan konfigurasi aktif (Default: `chunk_size = 500` token, `overlap = 50` token).                |  Tinggi   |
| **FR-06** | Pipeline  | Sistem memanggil API `gemini-embedding-001` untuk setiap _chunk_ dan melakukan _upsert_ ke Qdrant beserta metadata-nya.                     |  Tinggi   |
| **FR-07** | Pipeline  | Saat konten di-update atau dihapus oleh Admin, sistem menghapus vektor lama yang terkait di Qdrant secara otomatis.                         |  Tinggi   |
| **FR-08** | Portal    | Pengunjung dapat melihat halaman Profil Yayasan, Program Pendidikan, serta daftar dan detail Berita/Pengumuman.                             |  Tinggi   |
| **FR-09** | Chatbot   | Pengunjung dapat mengirim pertanyaan melalui _floating widget_ chatbot di halaman publik.                                                   |  Tinggi   |
| **FR-10** | Chatbot   | Sistem mengubah pertanyaan menjadi vektor, mengambil Top-K (Default: $K=3$ atau $K=5$) _chunk_ dari Qdrant menggunakan _Cosine Similarity_. |  Tinggi   |
| **FR-11** | Chatbot   | Sistem menggabungkan _chunk_ terpilih ke dalam _System Prompt_ Bahasa Indonesia formal dan memanggil API Groq untuk menghasilkan jawaban.   |  Tinggi   |
| **FR-12** | Chatbot   | Sistem menolak menjawab secara sopan apabila informasi tidak ditemukan di dalam konteks (_out-of-scope handling_).                          |  Tinggi   |
| **FR-13** | Telemetry | Sistem mencatat _timestamp_ presisi (milidetik) untuk setiap tahapan pengindeksan dan tahapan tanya-jawab ke dalam tabel log pengujian.     |  Tinggi   |

---

## 2. Rancangan Skema Basis Data (MySQL)

Berikut adalah struktur tabel utama yang perlu Anda buat di migrasi Laravel:

### A. Tabel `users`

- `id` (BIGINT, PK, Auto Increment)
- `name` (VARCHAR)
- `email` (VARCHAR, Unique)
- `password` (VARCHAR)
- `timestamps`

### B. Tabel `contents` (Menyimpan seluruh entitas informasi yayasan)

- `id` (BIGINT, PK, Auto Increment)
- `category` (ENUM: `'profil'`, `'program'`, `'berita'`, `'pengumuman'`)
- `title` (VARCHAR 255)
- `slug` (VARCHAR 255, Unique)
- `body` (LONGTEXT) — _Isi konten dari Rich Text / Markdown Editor_
- `is_published` (BOOLEAN, Default: `true`)
- `published_at` (TIMESTAMP, Nullable)
- `indexing_status` (ENUM: `'pending'`, `'processing'`, `'indexed'`, `'failed'`)
- `last_indexed_at` (TIMESTAMP, Nullable)
- `timestamps`

### C. Tabel `content_vectors` (Tabel Pemetaan / Mapping Konten ke Qdrant)

- `id` (BIGINT, PK, Auto Increment)
- `content_id` (BIGINT, FK ke `contents.id` ON DELETE CASCADE)
- `deterministic_key` (VARCHAR 100) — _Format: `{category}_{content_id}_chunk_{index}`_
- `qdrant_point_id` (UUID) — _UUID v5 hasil generate dari `deterministic_key` untuk ID di Qdrant_
- `chunk_index` (INT) — _Urutan chunk (0, 1, 2, dst.)_
- `chunk_text` (TEXT) — _Teks potongan chunk untuk inspeksi dan debugging evaluasi RAGAS_
- `token_count` (INT)
- `timestamps`

### D. Tabel `rag_telemetry_logs` (Untuk otomatis mengambil data Bab 3.1.2 poin 4)

- `id` (BIGINT, PK, Auto Increment)
- `operation_type` (ENUM: `'indexing_create'`, `'indexing_update'`, `'indexing_delete'`, `'chat_query'`)
- `reference_id` (VARCHAR, Nullable) — _ID Konten atau ID Sesi Chat_
- `chunk_size_config` (INT) — _Misal: 300, 500, 800_
- `top_k_config` (INT, Nullable) — _Misal: 3, 5_
- `preprocess_ms` (FLOAT, Nullable) — _Durasi preprocessing & chunking (ms)_
- `embedding_ms` (FLOAT, Nullable) — _Durasi request Gemini Embedding API (ms)_
- `vector_db_ms` (FLOAT, Nullable) — _Durasi upsert/search Qdrant (ms)_
- `llm_generation_ms` (FLOAT, Nullable) — _Durasi request Groq API (ms)_
- `total_latency_ms` (FLOAT) — _Total waktu eksekusi ujung-ke-ujung (ms)_
- `retrieved_keys` (JSON, Nullable) — _Daftar `deterministic_key` yang terambil pada Top-K (untuk hitung Hit Rate@K)_
- `created_at` (TIMESTAMP)

---

## 3. Desain Arsitektur Pipeline & Prompt

### A. Alur Dynamic Vector Indexing (Delete-then-Upsert Pattern)

1. Admin klik **Simpan** pada form Konten di Dashboard (Inertia POST/PUT ke `ContentController`).
2. `ContentController` menyimpan data ke tabel `contents` dengan `indexing_status = 'pending'`.
3. Laravel memicu `SyncContentVectorJob::dispatch($content->id)` ke Queue (Database/Redis Queue).
4. Worker di latar belakang menjalankan `SyncContentVectorJob`:
    - **Catat Timestamp Mulai ($T_0$).**
    - **Langkah 1 (Cleanup):** Ambil semua `qdrant_point_id` milik `$content->id` dari tabel `content_vectors`. Jika ada, kirim perintah _Delete Points_ ke Qdrant dan hapus baris terkait di `content_vectors`.
    - **Langkah 2 (Preprocessing):** Ambil `title` dan `body`, bersihkan HTML tags, gabungkan menjadi format: `"Judul: {title}\nKategori: {category}\nIsi: {clean_body}"`.
    - **Langkah 3 (Dynamic Chunking):** Pecah teks berdasarkan parameter `config('rag.chunk_size')` (500 token) dan `config('rag.chunk_overlap')` (50 token).
    - **Langkah 4 (Embedding):** Kirim setiap potongan _chunk_ ke `gemini-embedding-001` via Prism PHP.
    - **Langkah 5 (Vector Upsert):** Susun _payload_ untuk Qdrant yang berisi `content_id`, `deterministic_key`, `category`, `title`, dan `chunk_text`. Lakukan _Upsert_ ke Collection Qdrant.
    - **Langkah 6 (Save Mapping & Log):** Simpan data pemetaan baru ke `content_vectors`, ubah status konten menjadi `indexed`, dan simpan selisih waktu ke `rag_telemetry_logs`.

### B. Desain System Prompt Chatbot (Bahasa Indonesia Formal & Anti-Halusinasi)

Gunakan _template prompt_ berikut pada `RagChatService.php` Anda untuk menjamin skor **Faithfulness** yang tinggi pada saat diuji dengan RAGAS:

```text
Anda adalah Asisten Virtual Resmi Yayasan Pendidikan. Tugas Anda adalah menjawab pertanyaan pengunjung secara sopan, jelas, menggunakan Bahasa Indonesia yang formal dan baku.

INSTRUKSI KETAT:
1. Jawablah pertanyaan HANYA berdasarkan informasi yang tertulis pada [KONTEKS] di bawah ini.
2. DILARANG KERAS mengarang informasi, menebak biaya, jadwal, atau persyaratan yang tidak tertulis secara eksplisit di dalam [KONTEKS].
3. Apabila informasi yang ditanyakan tidak ditemukan di dalam [KONTEKS], Anda WAJIB menjawab persis seperti ini: "Mohon maaf, informasi mengenai hal tersebut belum tersedia pada basis data resmi yayasan kami. Silakan menghubungi kontak administrasi yayasan untuk informasi lebih lanjut."
4. Jangan menyebutkan kata "[KONTEKS]" atau istilah teknis sistem kepada pengguna.

[KONTEKS]
{gabungan_teks_top_k_chunks}
[/KONTEKS]

Pertanyaan Pengunjung: {pertanyaan_user}
Jawaban Resmi:
```

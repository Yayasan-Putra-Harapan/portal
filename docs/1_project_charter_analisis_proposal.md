# PROJECT CHARTER & ANALISIS EKSEKUTIF PROPOSAL

**Nama Proyek:** Portal Web Yayasan Pendidikan dengan Chatbot RAG & Dynamic Vector Indexing  
**Pemilik Proyek / Peneliti:** Gilang Happy Dwinugroho (H1D023015)  
**Institusi:** Jurusan Informatika, Fakultas Teknik, Universitas Jenderal Soedirman  
**Metode Pengembangan:** Waterfall  
**Target Waktu:** 4 Bulan (September – Desember 2026)

---

## 1. Executive Summary & Analisis Kelayakan Teknis

Proyek ini bertujuan membangun portal informasi yayasan pendidikan beserta Content Management System (CMS) yang terintegrasi secara _real-time_ dengan asisten virtual berbasis _Retrieval-Augmented Generation_ (RAG). Nilai kebaruan (_novelty_) dan fokus teknis utama terletak pada **Dynamic Vector Indexing Pipeline**, di mana operasi CRUD pada CMS langsung memicu pembaruan basis pengetahuan vektor di latar belakang (_background job_) tanpa menyebabkan _downtime_ atau _latency spike_ pada halaman publik.

### Evaluasi Arsitektur & Tech Stack (PM Review)

1. **Monolith Modern (Laravel + Inertia.js + React):** Keputusan menggunakan Inertia.js sangat efisien untuk proyek dikerjakan mandiri (_solo developer_). Anda tidak perlu membangun dan mengamankan REST API terpisah untuk komunikasi CMS dan Frontend, sehingga waktu _development_ dapat dipangkas hingga 30%.
2. **Asynchronous Pipeline (Laravel Queue):** Penggunaan _Queue_ adalah kunci utama keberhasilan Rumusan Masalah ke-2 dan ke-3. Pemrosesan _chunking_, pemanggilan API _embedding_, dan _upsert_ ke Qdrant tidak boleh dijalankan pada _main thread_ HTTP request admin.
3. **Pustaka Orkestrasi (Prism PHP):** Penggunaan Prism PHP di ekosistem Laravel sangat tepat untuk menstandarisasi pemanggilan ke penyedia eksternal (Google Gemini untuk Embedding & Groq untuk LLM Generation).
4. **Vector Database (Qdrant):** Qdrant mendukung penyimpanan _payload_ (metadata) dan pencarian berbasis _Cosine Similarity_ yang sangat cepat, serta dapat dijalankan secara lokal via Docker maupun menggunakan Qdrant Cloud Free Tier.

---

## 2. Daftar Risiko Proyek & Strategi Mitigasi (Risk Register)

Sebagai Project Manager, berikut adalah pemetaan risiko teknis selama fase _development_ dan pengujian beserta solusinya:

| ID       | Risiko Teknis                                                                                                                                                                                         |                         Dampak                          | Probabilitas | Strategi Mitigasi                                                                                                                                                                                                                                                                     |
| :------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-----------------------------------------------------: | :----------: | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **R-01** | **Masalah _Orphan Vectors_ saat Update Konten:** Jika artikel diedit menjadi lebih pendek, sisa _chunk_ lama di Qdrant tidak tertimpa oleh proses _upsert_ biasa.                                     |          Tinggi (Memicu halusinasi data lama)           |    Tinggi    | Gunakan strategi **Delete-then-Insert** pada level item konten. Saat konten di-update, hapus semua titik vektor di Qdrant yang memiliki `content_id` terkait (menggunakan fitur _Delete by Filter_ atau daftar ID dari tabel mapping MySQL), baru lakukan _upsert_ _chunk_ yang baru. |
| **R-02** | **Format ID Titik Vektor (Point ID) di Qdrant:** Qdrant hanya menerima Point ID berupa _Unsigned Integer 64-bit_ atau _UUID_, bukan string bebas seperti `"berita_1_chunk_1"`.                        |         Tinggi (Error saat _upsert_ API Qdrant)         |    Pasti     | Buat UUID deterministik menggunakan ` Ramsey\Uuid\Uuid::uuid5(Uuid::NAMESPACE_DNS, "berita_1_chunk_1")` di Laravel, lalu simpan string aslinya (`berita_1_chunk_1`) di dalam _Payload_ Qdrant dan tabel mapping MySQL.                                                                |
| **R-03** | **Rate Limit pada API Gratis (Groq / Gemini / OpenAI untuk RAGAS):** Pengujian berulang (30x latensi + evaluasi RAGAS pada berbagai variasi _chunk_) dapat menembus batas _Request Per Minute (RPM)_. |           Sedang (Proses pengujian terhenti)            |    Tinggi    | Tambahkan _delay/sleep_ antar-request pada _script_ pengujian otomatis, dan aktifkan mekanisme `tries` serta `backoff` pada _Job_ Laravel Queue.                                                                                                                                      |
| **R-04** | **Ketidakkonsistenan Perhitungan Token vs Karakter:** Model _embedding_ menghitung batas berdasarkan _token_, sedangkan pemecahan teks di PHP umumnya berbasis karakter atau kata.                    | Sedang (Ukuran _chunk_ meleset dari target 300/500/800) |    Sedang    | Gunakan estimasi standar Bahasa Indonesia ($1 \text{ token} \approx 4 \text{ karakter}$ atau $0.75 \text{ kata}$) secara konsisten, atau gunakan _library_ tokenizer seperti `yethee/tiktoken` untuk PHP agar pemotongan 300, 500, dan 800 token akurat.                              |

---

## 3. Ruang Lingkup Proyek (Scope Baseline)

### In-Scope (Dalam Lingkup):

- Landing page publik: Beranda, Profil Yayasan, Program Pendidikan, Berita & Pengumuman.
- Dashboard Admin CMS: Autentikasi admin, CRUD Konten, pemantauan status indeks vektor (_Synced / Pending / Failed_).
- Dynamic Vector Indexing Pipeline: _Text preprocessing_ (strip HTML tags, normalisasi spasi), _dynamic chunking_ (parameterisasi ukuran & overlap), _embedding_ (`gemini-embedding-001`), dan _vector upsert/delete_ ke Qdrant.
- Widget Chatbot Publik: Antarmuka _floating chat_, pencarian Top-K dengan _cosine similarity_, _prompt augmentation_ Bahasa Indonesia formal, dan penolakan _out-of-scope_.
- Instrumen Eksperimen: _Logging timestamp_ otomatis untuk latensi, _script_ eksperimen variasi _chunk_ (300, 500, 800 token) & Top-K (3, 5), _script_ uji beban k6, dan evaluasi RAGAS.

### Out-of-Scope (Di Luar Lingkup):

- Pemrosesan dokumen non-teks (ekstraksi gambar/OCR, video, atau unggah file PDF/Word mentah—input fokus melalui editor teks CMS).
- Pelatihan (_fine-tuning_) model LLM atau model _embedding_ dari awal.
- Manajemen pendaftaran siswa baru (PPDB) atau sistem pembayaran keuangan yayasan.

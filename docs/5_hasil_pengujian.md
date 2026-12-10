# HASIL PENGUJIAN & EKSPERIMEN (Fase 4 / Bab 4)

Dokumen ini mencatat hasil eksekusi pengujian pada sistem Portal Yayasan + Chatbot RAG.
Terakhir diperbarui: **15 November 2026**.

---

## 1. Lingkungan Pengujian

| Komponen           | Nilai                                                                                                    |
| :----------------- | :------------------------------------------------------------------------------------------------------- |
| Aplikasi           | Laravel 13.42.0 + Inertia v3 + React 19                                                                  |
| PHP                | 8.3 (container `php:8.3-cli`)                                                                            |
| Database           | MySQL 8.4                                                                                                |
| Vector DB          | Qdrant (`yayasan_knowledge_base`, 768 dimensi, Cosine)                                                   |
| Embedding          | `gemini-embedding-001` (768 dim)                                                                         |
| LLM                | `openai/gpt-oss-120b` (Groq)                                                                             |
| Konfigurasi indeks | `chunk_size=500`, `overlap=50`, `top_k=3`, `threshold=0.35` (dikembalikan ke default setelah eksperimen) |
| Dataset uji        | `tests/rag_evaluation/evaluation_questions.json` (24 in-scope + 6 out-of-scope)                          |
| Data pengetahuan   | 6 konten (`ContentSeeder`)                                                                               |

> Catatan deviasi: dokumen awal menetapkan `llama-3.3-70b-versatile`. Model tersebut sudah dihapus
> dari katalog Groq (error 404), sehingga diganti `openai/gpt-oss-120b` yang tersedia pada akun uji.

---

## 2. Pengujian Black Box CMS (EP & BVA)

Dijalankan via `php artisan test` (PHPUnit). Seluruh suite: **65 test lulus (277 assertion)**.

| Uji                     | Kelas Ekuivalensi / Batas | Input                              | Ekspektasi                                                         | Hasil |
| :---------------------- | :------------------------ | :--------------------------------- | :----------------------------------------------------------------- | :---: |
| Judul valid             | BVA batas atas (255)      | 255 karakter                       | Lolos                                                              |  ✅   |
| Judul invalid           | BVA > batas atas          | 256 karakter                       | Gagal (`title`)                                                    |  ✅   |
| Isi valid               | BVA batas bawah (20)      | 20 karakter                        | Lolos                                                              |  ✅   |
| Isi invalid             | BVA < batas bawah         | 19 karakter                        | Gagal (`body`)                                                     |  ✅   |
| Kategori valid          | EP kelas valid            | `profil/program/berita/pengumuman` | Lolos                                                              |  ✅   |
| Kategori invalid        | EP kelas invalid          | `tidak-valid`                      | Gagal (`category`)                                                 |  ✅   |
| Slug unik               | EP konflik                | slug sudah dipakai                 | Gagal (`slug`)                                                     |  ✅   |
| Checkbox publish kosong | EP nilai absen            | tanpa `is_published`               | Tersimpan sebagai draf (`is_published=false`, `published_at=null`) |  ✅   |
| Tamu akses CMS          | Otorisasi                 | —                                  | Redirect ke login                                                  |  ✅   |
| Simpan konten           | Integrasi                 | valid                              | Status `pending`, `SyncContentVectorJob` terkirim                  |  ✅   |
| Hapus konten            | Integrasi                 | —                                  | Data terhapus, `DeleteContentVectorJob` terkirim                   |  ✅   |

Berkas uji: `tests/Feature/Admin/ContentAdminTest.php`, `tests/Unit/TextChunkerServiceTest.php`,
`tests/Feature/SyncContentVectorJobTest.php`, `tests/Feature/PublicPortalTest.php`, `tests/Feature/RagChatTest.php`.

---

## 3. Eksperimen Tahap 1 — Variasi Ukuran Chunk (K = 3)

Perintah: `php artisan rag:evaluate --chunk-size=<n> --overlap=<n> --top-k=3 --delay=2`

| Chunk / Overlap |    Hit Rate@3    | Latensi retrieval rata-rata | Artefak                         |
| :-------------- | :--------------: | :-------------------------: | :------------------------------ |
| **300 / 30**    | **24/24 (100%)** |        **602,09 ms**        | `chunk300_overlap30_topk3.json` |
| 500 / 50        |   24/24 (100%)   |          834,03 ms          | `chunk500_overlap50_topk3.json` |
| 800 / 80        |   24/24 (100%)   |          841,04 ms          | `chunk800_overlap80_topk3.json` |

**Kesimpulan tahap 1:** Hit Rate identik (100%) pada semua ukuran chunk; **chunk 300 token** dipilih
sebagai ukuran terbaik karena latensi retrieval terendah (602 ms, 28–29% lebih cepat dari 500/800).
Latensi retrieval = waktu embedding pertanyaan + pencarian Qdrant.

---

## 4. Eksperimen Tahap 2 — Variasi Top-K pada Chunk Terbaik (300)

Perintah: `php artisan rag:evaluate --chunk-size=300 --overlap=30 --top-k=<K>`

| Top-K |  Hit Rate@K  | Latensi retrieval rata-rata | Artefak                         |
| :---- | :----------: | :-------------------------: | :------------------------------ |
| 3     | 24/24 (100%) |          602,09 ms          | `chunk300_overlap30_topk3.json` |
| 5     | 24/24 (100%) |          667,33 ms          | `chunk300_overlap30_topk5.json` |

**Kesimpulan tahap 2:** Menambah Top-K dari 3 ke 5 tidak meningkatkan Hit Rate (sudah 100%) dan
menambah latensi ±65 ms. **K = 3** dipertahankan sebagai default.

---

## 5. Uji Kesegaran Informasi (10× Create / Update / Delete)

Perintah: `php artisan rag:freshness-test --iterations=10`

| Operasi                           |  n  |    Min    | Rata-rata |     p95     |    Maks     |
| :-------------------------------- | :-: | :-------: | :-------: | :---------: | :---------: |
| Create (simpan + indeks)          | 10  | 529,44 ms | 712,73 ms |  932,90 ms  |  932,90 ms  |
| Update (ubah + indeks ulang)      | 10  | 519,49 ms | 745,30 ms | 1.195,56 ms | 1.195,56 ms |
| Delete (hapus + bersihkan vektor) | 10  |  7,19 ms  | 10,58 ms  |  17,05 ms   |  17,05 ms   |

Data mentah: `uji_kesegaran.csv`.

Telemetri pendukung (tabel `rag_telemetry_logs`, seluruh sesi uji):

| operation_type    | Jumlah |  Rata-rata  |     Min     |     Maks     |
| :---------------- | :----: | :---------: | :---------: | :----------: |
| `indexing_create` |   18   |  827,50 ms  |  511,21 ms  | 2.081,20 ms  |
| `indexing_update` |   60   |  684,62 ms  |  427,62 ms  | 1.776,51 ms  |
| `indexing_delete` |   12   |   3,43 ms   |   2,51 ms   |   4,65 ms    |
| `chat_query`      |   34   | 2.564,97 ms | 1.007,89 ms | 11.576,67 ms |

> Delete jauh lebih cepat karena hanya mengirim perintah hapus ke Qdrant (tanpa embedding).
> Operasi create/update didominasi latensi API embedding Gemini.

---

## 6. Evaluasi RAGAS (Faithfulness & Answer Relevancy)

Status: **data siap, eksekusi belum dilakukan** (butuh lingkungan Python + key LLM juri).

Ekspor data: `php artisan rag:export-ragas` → `storage/app/rag_evaluation/hasil_uji_chatbot_24_inscope.json`

| Item                       | Hasil                                                         |
| :------------------------- | :------------------------------------------------------------ |
| Jumlah pertanyaan in-scope | 24                                                            |
| Jawaban ditolak (refusal)  | 0                                                             |
| Contoh jawaban             | _"Program PAUD yayasan melayani anak usia 4 sampai 6 tahun."_ |
|                            | _"Libur semester ganjil dimulai pada tanggal 23 Desember."_   |

Cara eksekusi:

```bash
pip install pandas datasets ragas
# set kredensial LLM juri (mis. OPENAI_API_KEY) lalu:
python tests/rag_evaluation/ragas_evaluation.py
# output: skor_ragas_bab4.csv
```

---

## 7. Uji Beban k6

Status: **belum dieksekusi** (k6 belum terpasang di mesin uji).

Skrip: `tests/rag_evaluation/load_test.js` (20 VU, 30 detik, asersi status 200 & muat < 500 ms).

```bash
# pasang k6 lebih dulu: winget install k6
k6 run tests/rag_evaluation/load_test.js
```

Bandingkan metrik `http_req_duration` (avg/med/p95) pada kondisi **idle** dan **saat indexing aktif**
(admin menyimpan konten berulang agar queue bekerja).

---

## 8. UAT (8 Skenario Tugas)

Status: **belum dilaksanakan** (membutuhkan responden). Rincian skenario UAT-01 s.d. UAT-08
terdapat pada `docs/4_wbs_qa_testing_playbook.md`.

---

## 9. Catatan & Keterbatasan

1. **Hit Rate 100% pada semua konfigurasi** menunjukkan dataset uji masih mudah (jawaban berada
   pada satu dokumen). Untuk memperoleh variasi antar-chunk, disarankan menambah pertanyaan yang
   membutuhkan konteks lebih panjang atau lintas dokumen (mis. _"Program apa saja yang menyediakan beasiswa?"_).
2. **Rate limit / gangguan transien API gratis** pernah terjadi (`403`/connection error). Perintah
   eksperimen sudah memakai `retry(3)` + jeda antar-permintaan (`--delay`).
3. Ukuran chunk dihitung dengan estimasi 1 kata ≈ 1,3 token (sesuai blueprint), bukan tokenizer presisi.
4. Konfigurasi aktif sistem setelah eksperimen dikembalikan ke default: `chunk_size=500`, `overlap=50`, `top_k=3`.

---

## 10. Daftar Artefak

| Berkas                                                         | Isi                                       |
| :------------------------------------------------------------- | :---------------------------------------- |
| `storage/app/rag_evaluation/chunk300_overlap30_topk3.json`     | Hit Rate@3 chunk 300                      |
| `storage/app/rag_evaluation/chunk500_overlap50_topk3.json`     | Hit Rate@3 chunk 500                      |
| `storage/app/rag_evaluation/chunk800_overlap80_topk3.json`     | Hit Rate@3 chunk 800                      |
| `storage/app/rag_evaluation/chunk300_overlap30_topk5.json`     | Hit Rate@5 chunk 300                      |
| `storage/app/rag_evaluation/uji_kesegaran.csv`                 | Latensi 30 operasi (create/update/delete) |
| `storage/app/rag_evaluation/hasil_uji_chatbot_24_inscope.json` | Data mentah evaluasi RAGAS                |
| `tests/rag_evaluation/load_test.js`                            | Skrip uji beban k6                        |
| `tests/rag_evaluation/ragas_evaluation.py`                     | Skrip evaluasi RAGAS                      |

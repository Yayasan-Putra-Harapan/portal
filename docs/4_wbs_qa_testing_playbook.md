# WORK BREAKDOWN STRUCTURE (WBS) & TESTING PLAYBOOK

Dokumen ini memetakan langkah kerja mingguan Anda serta panduan praktis mengeksekusi **7 Metrik Pengujian** (Tabel 2 pada Proposal) agar data Bab 4 terkumpul dengan rapi dan valid.

---

## 1. Work Breakdown Structure (Sprint & Milestone Checklist)

Gunakan daftar periksa (_checklist_) ini untuk melacak progres pembuatan sistem:

### Fase 1: Setup & Fondasi Data (Minggu 1 - 2)

- [ ] Inisialisasi proyek Laravel + Inertia.js (React) + Tailwind CSS.
- [ ] Setup database MySQL dan jalankan migrasi (`users`, `contents`, `content_vectors`, `rag_telemetry_logs`, `jobs`).
- [ ] Setup Qdrant (via Docker lokal `docker run -p 6333:6333 qdrant/qdrant` atau Qdrant Cloud).
- [ ] Instalasi dan konfigurasi Prism PHP untuk koneksi ke Google Gemini (`gemini-embedding-001`) dan Groq API.
- [ ] Penyusunan dokumen _Data Basis Pengetahuan Awal_ (Profil Yayasan, Program Pendidikan, Biaya, Jadwal, Pengumuman) dan **30 Pertanyaan Uji** (24 _in-scope_ + 6 _out-of-scope_) beserta _Ground Truth_-nya.

### Fase 2: Pengembangan CMS & Dynamic Vector Pipeline (Minggu 3 - 4)

- [ ] Pembuatan halaman Login Admin dan Layout Dashboard CMS (Inertia React).
- [ ] Implementasi CRUD Konten (`ContentController`) dengan validasi _Equivalence Partitioning_ & _Boundary Value Analysis_.
- [ ] Implementasi `TextChunkerService`, `EmbeddingService`, dan `QdrantVectorService`.
- [ ] Implementasi `SyncContentVectorJob` dan `DeleteContentVectorJob` menggunakan Laravel Queue (`php artisan queue:work`).
- [ ] Penambahan indikator _real-time status_ di tabel Admin (`Pending` -> `Processing` -> `Indexed`).

### Fase 3: Pengembangan Portal Publik & Widget Chatbot (Minggu 5 - 6)

- [ ] Pembuatan halaman Landing Page Publik (Beranda, Profil, Program Pendidikan, Berita/Pengumuman).
- [ ] Pembuatan komponen `ChatbotWidget.jsx` (Floating button, ruang percakapan, _loading state_ indikator mengetik).
- [ ] Implementasi `RagOrchestratorService.php` (Query Embedding -> Qdrant Top-K Search -> System Prompt -> Groq API).
- [ ] Integrasi pencatatan otomatis `RagTelemetryLog` pada setiap proses _indexing_ dan _chat query_.

### Fase 4: Eksekusi Pengujian & Eksperimen Bab 4 (Minggu 7 - 8)

- [ ] Eksekusi Black Box Testing (EP & BVA) pada form CMS.
- [ ] Eksekusi eksperimen Tahap 1: Variasi Ukuran Chunk (300, 500, 800 token) dan catat _Hit Rate@K_.
- [ ] Eksekusi eksperimen Tahap 2: Variasi Top-K ($K=3$ dan $K=5$) pada ukuran _chunk_ terbaik.
- [ ] Eksekusi Uji Kesegaran Informasi (10x Create, 10x Update, 10x Delete) dan ukur latensi 30x.
- [ ] Eksekusi uji beban halaman publik dengan **k6** (Saat _idle_ vs Saat _indexing_ berjalan).
- [ ] Eksekusi skrip Python **RAGAS** untuk menghitung _Faithfulness_ dan _Answer Relevancy_.
- [ ] Pelaksanaan **UAT berbasis 8 Skenario Tugas** bersama responden uji.

---

## 2. Panduan Eksekusi Pengujian (Testing Playbook)

### A. Skenario Uji Beban Halaman Publik dengan `k6` (Metrik 5)

Simpan kode berikut sebagai `load_test.js` dan jalankan perintah `k6 run load_test.js` pada dua kondisi: (1) Saat sistem tidak melakukan pengindeksan, dan (2) Saat admin memicu pengindeksan konten secara beruntun di _background queue_.

```javascript
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
    vus: 20, // 20 Virtual Users mengakses bersamaan
    duration: '30s',
};

export default function () {
    const res = http.get('http://localhost:8000/');
    check(res, {
        'status halaman 200': (r) => r.status === 200,
        'waktu muat < 500ms': (r) => r.timings.duration < 500,
    });
    sleep(1);
}
```

_Data yang diambil untuk Bab 4:_ Bandingkan nilai rata-rata (`avg`), median (`med`), dan `p(95)` dari `http_req_duration` antara kondisi _idle_ dan kondisi _indexing aktif_. Karena menggunakan Laravel Queue, selisihnya seharusnya sangat kecil (membuktikan layanan web tidak terganggu).

---

### B. Template Skrip Evaluasi RAGAS (Metrik 6)

Setelah Anda menjalankan 24 pertanyaan _in-scope_ pada chatbot, ekspor hasilnya dari database Laravel ke dalam format JSON/CSV dengan kolom: `question`, `answer` (jawaban chatbot), `contexts` (array teks _chunk_ yang diambil Qdrant), dan `ground_truth` (kunci jawaban). Lalu jalankan skrip Python berikut:

```python
import pandas as pd
from datasets import Dataset
from ragas import evaluate
from ragas.metrics import faithfulness, answer_relevancy

# 1. Muat data hasil pengujian dari aplikasi Laravel
df = pd.read_json("hasil_uji_chatbot_24_inscope.json")
# Pastikan kolom 'contexts' bertipe list of strings: ["chunk 1", "chunk 2"]

dataset = Dataset.from_pandas(df)

# 2. Jalankan evaluasi RAGAS
result = evaluate(
    dataset,
    metrics=[faithfulness, answer_relevancy],
)

# 3. Simpan hasil ke CSV untuk tabel Bab 4 Skripsi
result_df = result.to_pandas()
result_df.to_csv("skor_ragas_bab4.csv", index=False)
print("Rata-rata Skor RAGAS:")
print(result)
```

---

### C. Rancangan 8 Skenario Tugas UAT (Metrik 7 - Bab 3.4.4.d)

Berikut adalah rincian 8 skenario tugas representatif yang siap Anda gunakan pada lembar observasi UAT:

| Kode Tugas | Peran      | Deskripsi Skenario Tugas                                                                                                       | Kriteria Keberhasilan                                                   |
| :--------- | :--------- | :----------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------- |
| **UAT-01** | Admin      | Login ke dashboard CMS dan memperbarui informasi **Profil Yayasan** (Visi & Misi).                                             | Data tersimpan dan status indeks berubah menjadi _Indexed_.             |
| **UAT-02** | Admin      | Menambahkan data **Program Pendidikan** baru beserta rincian biaya pendaftaran dan SPP.                                        | Data tampil di halaman publik dan terindeks ke Qdrant.                  |
| **UAT-03** | Admin      | Membuat **Pengumuman** jadwal ujian seleksi masuk yayasan.                                                                     | Pengumuman terbit dan status vektor _Indexed_.                          |
| **UAT-04** | Pengunjung | Membuka halaman portal publik dan menanyakan **biaya masuk program pendidikan** yang baru ditambahkan (UAT-02) kepada Chatbot. | Chatbot memberikan jawaban rincian biaya yang akurat sesuai data baru.  |
| **UAT-05** | Admin      | Mengubah (**Update**) tanggal ujian seleksi pada pengumuman (UAT-03) karena ada pengunduran jadwal.                            | Perubahan tersimpan dan vektor lama diperbarui.                         |
| **UAT-06** | Pengunjung | Menanyakan **jadwal ujian seleksi terbaru** kepada Chatbot sesaat setelah Admin memperbaruinya (UAT-05).                       | Chatbot menjawab dengan tanggal terbaru (bukan tanggal lama).           |
| **UAT-07** | Admin      | Menghapus (**Delete**) salah satu pengumuman kegiatan yang sudah selesai.                                                      | Data terhapus dari CMS dan dari indeks Qdrant.                          |
| **UAT-08** | Pengunjung | Menanyakan informasi di luar topik yayasan (**Out-of-Scope**), misal menanyakan resep masakan atau cuaca kepada Chatbot.       | Chatbot menolak menjawab secara sopan sesuai instruksi _System Prompt_. |

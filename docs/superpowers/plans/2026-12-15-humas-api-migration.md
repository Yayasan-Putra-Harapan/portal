# Migrasi Konten Publik ke API Humas — Implementation Plan

> **Untuk pelaksana:** ikuti task berurutan. Setiap task berakhir dengan test yang lulus + commit. Jangan lewati verifikasi.

**Goal:** Memindahkan sumber konten halaman publik (berita/pengumuman, galeri, agenda) ke API publik Modul Humas, serta menambah fitur unit, kritik & saran, dan survei — tanpa mematahkan pipeline RAG (inti skripsi).

**Architecture (usulan default, dapat diubah):**

- Satu `HumasClient` server-side (pola sama dengan `MdmClient`): `Http` + cache + retry, **tidak pernah melempar**, fallback ke DB lokal bila Humas mati.
- `PortalController` membaca dari `HumasClient`; bentuk payload ke React **dipertahankan identik** dengan sekarang → komponen publik minim perubahan.
- Pipeline RAG tetap utuh: `humas:sync` menarik publikasi/agenda ke tabel lokal lalu `SyncContentVectorJob` dijalankan seperti biasa. Jadi "dynamic vector indexing" tetap ada, pemicunya kini sinkronisasi Humas (bukan simpan admin).

**Tech Stack:** Laravel 13 (HTTP client, Cache, Scheduler, Queue), Inertia v3 + React 19, PHPUnit, Qdrant.

---

## Keputusan yang perlu dikonfirmasi (default dipakai bila tidak ada balasan)

| Isu                  | Default yang dipakai                       | Alternatif                               |
| -------------------- | ------------------------------------------ | ---------------------------------------- |
| Sumber konten publik | Humas API (server-side)                    | Client-side (butuh CORS_ALLOWED_ORIGINS) |
| Admin CMS lokal      | **Tetap**, jadi mirror/manual override     | Dipensiunkan                             |
| RAG                  | **Tetap**, diisi `humas:sync` → job indeks | Indeks langsung dari payload Humas       |
| Fitur baru           | units + kritik & saran + survei            | Hanya ganti konten                       |

Bila memilih "admin dipensiunkan" atau "RAG indeks langsung", hanya Phase 5 yang berubah — sisanya sama.

---

## Peta Endpoint → Portal

| Endpoint Humas                         | Dipakai untuk                      | Field → payload portal                                                                                                                     |
| -------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /api/public/units`                | filter unit, dropdown form         | `id, kode_unit, nama_unit, jenjang`                                                                                                        |
| `GET /api/public/publikasi`            | beranda, daftar berita, pengumuman | `judul_publikasi→title, slug, isi_publikasi→body, gambar_url→image, published_at→date, jenis_publikasi→category, penulis, label_unit→unit` |
| `GET /api/public/publikasi/{slug\|id}` | detail berita/pengumuman           | idem + `body_html`                                                                                                                         |
| `GET /api/public/galeri`               | halaman galeri + beranda           | `gambar_url→src`, `judul_publikasi→alt`                                                                                                    |
| `GET /api/public/agenda`               | halaman agenda + beranda           | `nama_kegiatan→title, tanggal_mulai→date, waktu_kegiatan→time, lokasi_kegiatan→location, label_unit→unit, tujuan/deskripsi→description`    |
| `POST /api/public/masukan`             | form Kritik & Saran                | body: `nama_pengirim, kontak_pengirim, unit_id, jenis_masukan, judul_masukan, isi_masukan`                                                 |
| `GET /api/public/survei`               | daftar survei aktif                | `id, judul, pertanyaan[]`                                                                                                                  |
| `POST /api/public/survei/{id}/respon`  | kirim jawaban                      | `nama_responden (min 3, bukan "Anonim"), peran_responden, kontak_responden, jawaban{}`                                                     |

Catatan: autentikasi tidak ada (publik), rate-limit 60/menit → wajib cache. CORS hanya relevan bila memilih client-side.

---

## File Structure

**Baru**

- `app/Services/HumasClient.php` — klien HTTP + normalisasi + cache + fallback.
- `app/Http/Controllers/Public/FeedbackController.php` — POST masukan (proxy tipis ke Humas, validasi lokal).
- `app/Http/Controllers/Public/SurveyController.php` — GET daftar survei, POST respon.
- `app/Console/Commands/SyncHumasContent.php` — `humas:sync` (Phase 5).
- `config/services.php` (modify) — blok `humas`.
- `tests/Feature/Humas/HumasClientTest.php`
- `tests/Feature/Humas/PublicContentFromHumasTest.php`
- `tests/Feature/Humas/FeedbackFormTest.php`
- `tests/Feature/Humas/SurveyTest.php`
- `tests/Feature/Humas/SyncHumasContentTest.php`

**Ubah**

- `app/Http/Controllers/PortalController.php` — sumber data → `HumasClient`, fallback DB.
- `routes/web.php` — route form masukan + survei.
- `resources/js/pages/public/*.tsx` — hanya bila perlu (targetnya: tanpa perubahan, karena payload dipertahankan). Survey & feedback = halaman baru.
- `resources/js/components/portal/site-footer.tsx` — tautan survei/masukan (opsional).
- `tests/Feature/PublicPortalTest.php` — sesuaikan bila DB fallback berubah.
- `.env.example` — kunci `HUMAS_*`.

**Prinsip:** jangan duplikasi mapper. `HumasClient` mengembalikan bentuk yang **sudah** cocok dengan `newsPayload()/agendaPayload()/galleryPayload()` yang ada, sehingga `PortalController` cukup mengganti sumber.

---

## Phase 0 — Fondasi klien Humas

### Task 0.1: Config + `HumasClient` + test

**Files:**

- Modify: `config/services.php`
- Create: `app/Services/HumasClient.php`
- Create: `tests/Feature/Humas/HumasClientTest.php`

**Interfaces (Produces):**

- `HumasClient::enabled(): bool`
- `HumasClient::units(): list<array{id:int,kode:string,nama:string,jenjang:string}>`
- `HumasClient::publications(array $query=[]): list<array<string,mixed>>`
- `HumasClient::publication(string $slugOrId): ?array`
- `HumasClient::gallery(array $query=[]): list<array<string,mixed>>`
- `HumasClient::agenda(array $query=[]): list<array<string,mixed>>`
- `HumasClient::submitFeedback(array $payload): array{ok:bool,message:string,reference:?string}`
- `HumasClient::surveys(?int $unitId=null): list<array<string,mixed>>`
- `HumasClient::submitSurvey(int $id, array $payload): array{ok:bool,message:string}`

- [ ] **Step 1: Tambah blok config** di `config/services.php`:

```php
'humas' => [
    'base_url' => env('HUMAS_BASE_URL', 'https://api-humas.putraharapan.my.id'),
    'internal_url' => env('HUMAS_INTERNAL_URL', env('HUMAS_BASE_URL', 'https://api-humas.putraharapan.my.id')),
    'timeout' => (int) env('HUMAS_TIMEOUT', 10),
    'cache_ttl' => (int) env('HUMAS_CACHE_TTL', 300),
],
```

- [ ] **Step 2: Tulis test yang gagal** (`HumasClientTest`), pakai `Http::fake`:

```php
public function test_maps_publications_to_portal_shape(): void
{
    config(['services.humas.base_url' => 'https://api-humas.test']);
    Http::fake(['api-humas.test/api/public/publikasi*' => Http::response([
        'status' => 'success',
        'data' => [[
            'id' => 7, 'slug' => 'open-house', 'judul_publikasi' => 'Open House',
            'isi_publikasi' => '<p>Isi berita</p>', 'jenis_publikasi' => 'Kegiatan',
            'gambar_url' => 'https://cdn/x.jpg', 'published_at' => '2026-11-17T08:00:00Z',
            'penulis' => 'Humas',
        ]],
    ], 200)]);

    $rows = app(App\Services\HumasClient::class)->publications();

    $this->assertSame('Open House', $rows[0]['title']);
    $this->assertSame('https://cdn/x.jpg', $rows[0]['image']);
    $this->assertStringStartsWith('2026-11-17', $rows[0]['date']);
}
```

- [ ] **Step 3: Jalankan, pastikan gagal** (`docker exec portal-app-1 php artisan test --filter=HumasClientTest`).

- [ ] **Step 4: Implementasikan `HumasClient`** (pola `MdmClient`: baseUrl, acceptJson, timeout, retry `throw:false`, `Cache::remember`, log warning + return `[]` saat gagal). Mapper menghasilkan field portal (`title`, `slug`, `date`, `image`, `excerpt`, `body`, `unit`, `category`, `pinned=false`). `date` = `published_at` di-`Carbon::parse()->toDateString()`.

- [ ] **Step 5: Jalankan test sampai hijau.**

- [ ] **Step 6: Commit.**

```bash
git add config/services.php app/Services/HumasClient.php tests/Feature/Humas/HumasClientTest.php
git commit -m "feat(humas): klien API publik + normalisasi payload portal"
```

---

## Phase 1 — Konten publik dibaca dari Humas (dengan fallback DB)

### Task 1.1: `PortalController` pakai Humas

**Files:**

- Modify: `app/Http/Controllers/PortalController.php`
- Create: `tests/Feature/Humas/PublicContentFromHumasTest.php`

**Interfaces (Consumes):** seluruh method `HumasClient` dari Task 0.1.
**Interfaces (Produces):** prop Inertia `news`, `posts`, `post`, `related`, `events`, `gallery` tetap sama bentuknya.

- [ ] **Step 1: Test** — dengan `Http::fake` Humas mengembalikan 1 publikasi, `GET /` harus memakai data Humas (judul dari API), bukan dari DB:

```php
Http::fake(['*api/public/publikasi*' => Http::response(['status'=>'success','data'=>[[
  'id'=>1,'slug'=>'dari-humas','judul_publikasi'=>'Dari Humas','isi_publikasi'=>'<p>x</p>',
  'jenis_publikasi'=>'Informasi','gambar_url'=>null,'published_at'=>'2026-12-01','penulis'=>'Humas',
]]], 200), '*api/public/galeri*' => Http::response(['status'=>'success','data'=>[]],200)]);

$this->get(route('home'))->assertInertia(fn ($p) => $p->where('news.0.title', 'Dari Humas'));
```

- [ ] **Step 2: Implementasi** — ganti `News::query()...` di `home()/news()/newsShow()` dengan `$this->humas->publications(['per_page'=>... , 'q'=>...])`; `announcements()/announcementShow()` memakai `publications(['jenis'=>'Pengumuman'])`; `agenda()` memakai `agenda()`; `gallery()`/`galleryPayload()` memakai `gallery()`. Inject `HumasClient` di constructor.
- [ ] **Step 3: Fallback** — bila `$this->humas->enabled()` false atau hasil kosong karena error, pakai query DB lama (pertahankan method lama sebagai `...FromDatabase()`). Jangan sampai halaman 500 saat Humas mati.
- [ ] **Step 4: Test fallback** — `config(['services.humas.base_url'=>null])` + `Http::fake` 500 → halaman tetap 200 dan menampilkan data DB.
- [ ] **Step 5: Jalankan** `php artisan test --filter="PublicContentFromHumasTest|PublicPortalTest"`.
- [ ] **Step 6: Commit.**

```bash
git add app/Http/Controllers/PortalController.php tests/Feature/Humas/PublicContentFromHumasTest.php
git commit -m "feat(humas): halaman publik membaca data dari API Humas dengan fallback DB"
```

---

## Phase 2 — Filter unit sekolah

### Task 2.1: Unit dropdown & filter

**Files:**

- Modify: `app/Http/Controllers/PortalController.php` (prop `units`)
- Modify: `resources/js/pages/public/news-index.tsx`, `public/agenda.tsx` (dropdown unit, query `?unit_id=`)
- Modify: `routes/web.php` (route sudah ada; cukup baca `request('unit_id')`)
- Test: extend `tests/Feature/Humas/PublicContentFromHumasTest.php`

- [ ] **Step 1: Test** — `GET /berita?unit_id=4` meneruskan `unit_id` ke klien (assert `Http::assertSent` berisi `unit_id=4`).
- [ ] **Step 2: Implementasi** — `news()/agenda()` menerima `Request`, ambil `unit_id`, teruskan ke `publications()/agenda()`. Kirim prop `units` = `$this->humas->units()` untuk dropdown.
- [ ] **Step 3: Frontend** — tambahkan `<select>` unit yang `router.get` dengan `?unit_id=`. Pertahankan desain token portal publik (`text-ink`, `bg-paper`, dst).
- [ ] **Step 4: Verifikasi** `npm run types:check` + `vp check resources/js` + test.
- [ ] **Step 5: Commit.**

---

## Phase 3 — Form Kritik & Saran (POST /masukan)

### Task 3.1: Controller + route + halaman

**Files:**

- Create: `app/Http/Controllers/Public/FeedbackController.php`
- Create: `resources/js/pages/public/feedback.tsx`
- Modify: `routes/web.php` (`GET /masukan`, `POST /masukan`)
- Test: `tests/Feature/Humas/FeedbackFormTest.php`

**Interfaces:**

- `show(): Response` → prop `units` (dari `HumasClient::units()`), `jenis` = `['Kritik','Saran','Keluhan','Pertanyaan','Apresiasi']`.
- `store(Request): RedirectResponse` → validasi, panggil `submitFeedback`, flash toast, redirect balik.

- [ ] **Step 1: Test** — POST valid → 302 + `Http::assertSent(fn($r) => $r['jenis_masukan']==='Saran')`; POST tanpa `nama_pengirim` → 422.
- [ ] **Step 2: Implementasi validasi** (mirror body panduan):

```php
$data = $request->validate([
    'nama_pengirim' => ['required','string','min:3','max:150'],
    'kontak_pengirim' => ['nullable','string','max:120'],
    'unit_id' => ['nullable','integer'],
    'jenis_masukan' => ['required', Rule::in(['Kritik','Saran','Keluhan','Pertanyaan','Apresiasi'])],
    'judul_masukan' => ['required','string','min:3','max:150'],
    'isi_masukan' => ['required','string','min:10','max:2000'],
]);
```

- [ ] **Step 3: `submitFeedback`** mengembalikan `{ok,message,reference}`; controller flash `toast` dari `message`.
- [ ] **Step 4: Halaman React** — form Inertia `useForm`, tampilkan `errors`. Tautkan dari `/kontak`.
- [ ] **Step 5: Verifikasi + commit.**

---

## Phase 4 — Survei publik

### Task 4.1: Daftar + kirim jawaban

**Files:**

- Create: `app/Http/Controllers/Public/SurveyController.php`
- Create: `resources/js/pages/public/survey-index.tsx`, `resources/js/pages/public/survey-show.tsx`
- Modify: `routes/web.php` (`GET /survei`, `GET /survei/{id}`, `POST /survei/{id}/respon`)
- Test: `tests/Feature/Humas/SurveyTest.php`

- [ ] **Step 1: Test** — `GET /survei` meneruskan daftar dari `Http::fake`. POST respon dengan `nama_responden="Anonim"` → 422 (validasi lokal), `"Ibu Sari"` → diteruskan ke Humas.
- [ ] **Step 2: Validasi**:

```php
$data = $request->validate([
    'nama_responden' => ['required','string','min:3','max:150', function ($a,$v,$fail) {
        if (in_array(mb_strtolower(trim((string)$v)), ['anonim','-','n/a',''], true)) {
            $fail('Mohon isi nama lengkap Anda.');
        }
    }],
    'peran_responden' => ['nullable','string','max:120'],
    'kontak_responden' => ['nullable','string','max:120'],
    'jawaban' => ['required','array'],
]);
```

- [ ] **Step 3: `submitSurvey`** meneruskan `jawaban` apa adanya (id pertanyaan sudah `q1`, `q2`, … dari Humas).
- [ ] **Step 4: Frontend** — render pertanyaan `rating` (1–5) dan `teks`. Tautkan dari footer/kontak.
- [ ] **Step 5: Verifikasi + commit.**

---

## Phase 5 — RAG tetap hidup: sinkronisasi Humas → indeks

> Dilewati bila memilih "admin CMS dipensiunkan" atau "RAG indeks langsung".

### Task 5.1: `humas:sync`

**Files:**

- Create: `app/Console/Commands/SyncHumasContent.php`
- Modify: `routes/console.php` (jadwal tiap 5 menit)
- Test: `tests/Feature/Humas/SyncHumasContentTest.php`

**Interfaces (Consumes):** `HumasClient::publications()`, `HumasClient::agenda()`.
**Interfaces (Produces):** command `humas:sync` → upsert `News/Announcement/AgendaEvent` (by `slug`) → `SyncContentVectorJob::dispatch()` per record yang berubah.

- [ ] **Step 1: Test** — fake publikasi 1 item; jalankan `$this->artisan('humas:sync')`; assert `News::where('slug','...')->exists()` dan `Queue::assertPushed(SyncContentVectorJob::class)`.
- [ ] **Step 2: Implementasi** — petakan `jenis_publikasi`: `Pengumuman`→`Announcement`, sisanya→`News`. Upsert `updateOrCreate(['slug'], [... body, is_published, published_at, indexing_status='pending'])`. **Hanya dispatch job bila atribut berubah** (`wasChanged()`), agar tidak spam indeks.
- [ ] **Step 3: Jadwal** di `routes/console.php`:

```php
use Illuminate\Support\Facades\Schedule;
Schedule::command('humas:sync')->everyFiveMinutes()->withoutOverlapping();
```

- [ ] **Step 4: Verifikasi** jalankan `humas:sync` nyata (env Humas lokal/bisa diarahkan) lalu `php artisan rag:latency-report` untuk memastikan telemetri indeks tercatat.
- [ ] **Step 5: Commit.**

---

## Phase 6 — Verifikasi menyeluruh & dokumentasi

- [ ] `vendor/bin/pint --dirty --format agent`
- [ ] `npm run types:check`
- [ ] `npx vp check resources/js`
- [ ] `npm run build`
- [ ] `php artisan test --compact` (target: semua hijau, termasuk test Humas baru)
- [ ] Uji manual Playwright: beranda, /berita, /berita/{slug}, /pengumuman, /agenda, /galeri, /masukan, /survei (dengan `HUMAS_BASE_URL` mengarah ke stub lokal agar deterministik).
- [ ] Perbarui `.env.example` (`HUMAS_BASE_URL`, `HUMAS_INTERNAL_URL`, `HUMAS_TIMEOUT`, `HUMAS_CACHE_TTL`) dan `README` singkat bila ada.

---

## Kriteria Penerimaan

1. Dengan Humas aktif: seluruh halaman publik menampilkan data dari Humas (dibuktikan test `Http::fake`).
2. Dengan Humas mati: halaman tetap 200 dan menampilkan fallback DB (tidak ada 500).
3. Form masukan & survei mengirim ke endpoint Humas dengan validasi sesuai panduan (nama asli, jenis valid).
4. `humas:sync` mengisi tabel lokal + memicu indeks vektor; chatbot tetap menjawab dari konten terbaru.
5. `php artisan test` hijau; `pint`/`types:check`/`vp check`/`build` bersih.

## Risiko & Rollback

- **Rate-limit 60/menit** → wajib cache (default 300s); `humas:sync` tiap 5 menit memakai 2 request.
- **Humas sibuk/down** → `HumasClient` menelan error + fallback DB; jangan pernah throw ke halaman.
- **Perubahan bentuk API** → semua pemetaan terpusat di `HumasClient` (satu titik ubah).
- **Rollback** → cukup set `HUMAS_BASE_URL` kosong untuk kembali sepenuhnya ke DB lokal (fallback otomatis).

<?php

namespace Database\Seeders;

use App\Models\AgendaEvent;
use App\Models\Announcement;
use App\Models\ContactSetting;
use App\Models\EducationUnit;
use App\Models\FoundationProfile;
use App\Models\News;
use App\Models\ProfilePage;
use App\Models\Program;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class PortalContentSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        $this->seedNews();
        $this->seedAnnouncements();
        $this->seedAgenda();
        $this->seedEducationUnits();
        $this->seedPrograms();
        $this->seedAdditionalPrograms();
        $this->seedProfile();
        $this->seedFoundationProfile();
        $this->seedContactSetting();
    }

    private function seedEducationUnits(): void
    {
        $defaults = EducationUnit::defaults();

        EducationUnit::query()
            ->whereNotIn('slug', array_column($defaults, 'slug'))
            ->delete();

        foreach ($defaults as $unit) {
            EducationUnit::updateOrCreate(['slug' => $unit['slug']], $unit);
        }
    }

    private function seedAdditionalPrograms(): void
    {
        $programs = [
            [
                'slug' => 'boarding-school',
                'title' => 'Boarding School',
                'unit' => 'SMP Boarding · SMA Boarding',
                'level' => 'smp',
                'sort_order' => 4,
                'excerpt' => 'Asrama terarah untuk SMP dan SMA dengan ritme belajar, ibadah, dan kemandirian.',
                'body' => [
                    'Asrama Putra Harapan mengatur waktu belajar, ibadah, makan, dan istirahat dalam ritme yang jelas. Pendamping asrama tinggal bersama siswa dan berkoordinasi dengan wali kelas serta orang tua.',
                    'Kemandirian dibangun lewat tugas harian, kebersihan kamar, dan kegiatan bersama. Setiap pekan ada ruang evaluasi untuk mendengar dan memperbaiki.',
                ],
            ],
            [
                'slug' => 'karakter-kepemimpinan',
                'title' => 'Karakter dan Kepemimpinan',
                'unit' => 'SD · SMP · SMA',
                'level' => 'sd',
                'sort_order' => 5,
                'excerpt' => 'Adab, tanggung jawab, dan keberanian memimpin dilatih melalui kegiatan nyata.',
                'body' => [
                    'Kepemimpinan tidak hanya dipelajari di ruang kelas. Siswa mengambil peran dalam organisasi, kepanitiaan, dan kegiatan sosial di lingkungan sekolah.',
                    'Pembiasaan adab berjalan bersama: senyum, sapa, salam, antre, menjaga kebersihan, dan menghormati yang lebih tua.',
                ],
            ],
            [
                'slug' => 'literasi-numerasi',
                'title' => 'Literasi dan Numerasi',
                'unit' => 'SD · SMP · SMA',
                'level' => 'sd',
                'sort_order' => 6,
                'excerpt' => 'Membaca, menulis, dan bernalar angka menjadi kebiasaan lintas mata pelajaran.',
                'body' => [
                    'Sekolah menjalankan program literasi harian dengan bacaan yang dipilih sesuai jenjang. Guru mata pelajaran ikut mengaitkan bacaan dengan materi yang sedang dipelajari.',
                    'Numerasi dilatih lewat soal kontekstual dan proyek sederhana, bukan hanya latihan rumus. Hasilnya dipantau untuk menentukan pendampingan berikutnya.',
                ],
            ],
            [
                'slug' => 'sains-teknologi',
                'title' => 'Sains, Coding, dan Robotik',
                'unit' => 'SMP · SMA',
                'level' => 'sma',
                'sort_order' => 7,
                'excerpt' => 'Belajar sains dengan praktik, lalu merangkainya lewat coding dan proyek teknologi.',
                'body' => [
                    'Siswa mengunjungi laboratorium dan kampus untuk melihat sains bekerja. Pengalaman itu dibawa kembali ke kelas menjadi proyek, laporan, dan diskusi.',
                    'Kelas coding dan robotik tersedia sebagai ekstrakurikuler di SMP dan SMA. Fokusnya pada logika, kerja tim, dan keberanian mencoba.',
                ],
            ],
        ];

        foreach ($programs as $item) {
            Program::updateOrCreate(
                ['slug' => $item['slug']],
                [
                    'title' => $item['title'],
                    'unit' => $item['unit'],
                    'level' => $item['level'],
                    'sort_order' => $item['sort_order'],
                    'excerpt' => $item['excerpt'],
                    'body' => $this->html($item['body']),
                    'is_published' => true,
                    'published_at' => now(),
                    'indexing_status' => 'pending',
                ],
            );
        }
    }

    private function seedFoundationProfile(): void
    {
        FoundationProfile::query()->firstOrCreate(
            ['id' => 1],
            FoundationProfile::defaults(),
        );
    }

    private function seedContactSetting(): void
    {
        ContactSetting::query()->firstOrCreate(
            ['id' => 1],
            ContactSetting::defaults(),
        );
    }

    private function seedNews(): void
    {
        foreach ($this->news() as $item) {
            News::updateOrCreate(
                ['slug' => $item['slug']],
                [
                    'title' => $item['title'],
                    'excerpt' => $item['excerpt'],
                    'cover_path' => $item['cover_path'] ?? null,
                    'cover_alt' => $item['image_alt'] ?? null,
                    'unit' => $item['unit'] ?? null,
                    'body' => $this->html($item['body']),
                    'is_published' => true,
                    'is_pinned' => $item['pinned'] ?? false,
                    'published_at' => Carbon::parse($item['date']),
                    'indexing_status' => 'pending',
                ],
            );
        }
    }

    private function seedAnnouncements(): void
    {
        foreach ($this->announcements() as $item) {
            Announcement::updateOrCreate(
                ['slug' => $item['slug']],
                [
                    'title' => $item['title'],
                    'excerpt' => $item['excerpt'],
                    'unit' => $item['unit'] ?? null,
                    'body' => $this->html($item['body']),
                    'is_published' => true,
                    'is_pinned' => $item['pinned'] ?? false,
                    'published_at' => Carbon::parse($item['date']),
                    'expires_at' => isset($item['expires_at']) ? Carbon::parse($item['expires_at']) : null,
                    'indexing_status' => 'pending',
                ],
            );
        }
    }

    private function seedAgenda(): void
    {
        foreach ($this->agenda() as $index => $item) {
            $starts = Carbon::parse($item['date'].' '.str_replace(['.', '–'], [':', '-'], explode('–', (string) $item['time'])[0]));

            AgendaEvent::updateOrCreate(
                ['slug' => 'agenda-'.($index + 1).'-'.str($item['title'])->slug()],
                [
                    'title' => $item['title'],
                    'excerpt' => $item['description'],
                    'unit' => $item['unit'] ?? null,
                    'body' => $this->html([$item['description']]),
                    'event_starts_at' => $starts,
                    'event_location' => $item['location'] ?? null,
                    'is_published' => true,
                    'published_at' => Carbon::parse($item['date']),
                    'indexing_status' => 'pending',
                ],
            );
        }
    }

    private function seedPrograms(): void
    {
        $programs = [
            ['slug' => 'program-paud', 'title' => 'Program Pendidikan Anak Usia Dini (PAUD)', 'unit' => 'TPA · PG · TK', 'level' => 'paud', 'sort_order' => 1, 'body' => 'Program PAUD melayani anak usia 4 sampai 6 tahun. Kegiatan berlangsung Senin sampai Jumat pukul 07.30 sampai 10.30 WIB.'],
            ['slug' => 'program-beasiswa-prestasi', 'title' => 'Program Beasiswa Prestasi', 'unit' => 'Yayasan', 'level' => 'yayasan', 'sort_order' => 2, 'body' => 'Beasiswa diberikan kepada siswa dengan rata-rata nilai rapor minimal 85 dan penghasilan orang tua di bawah UMR. Beasiswa menanggung biaya SPP selama satu tahun ajaran.'],
            ['slug' => 'program-tahfidz', 'title' => 'Program Tahfidz Qur’an', 'unit' => 'SMP', 'level' => 'smp', 'sort_order' => 3, 'body' => 'Pembinaan hafalan Qur’an berjenjang dengan pendampingan musyrif asrama dan setoran rutin harian.'],
        ];

        foreach ($programs as $item) {
            Program::updateOrCreate(
                ['slug' => $item['slug']],
                [
                    'title' => $item['title'],
                    'unit' => $item['unit'],
                    'level' => $item['level'],
                    'sort_order' => $item['sort_order'],
                    'excerpt' => str($item['body'])->limit(120)->value(),
                    'body' => $this->html([$item['body']]),
                    'is_published' => true,
                    'published_at' => now(),
                    'indexing_status' => 'pending',
                ],
            );
        }
    }

    private function seedProfile(): void
    {
        $pages = [
            ['slug' => 'profil-sejarah', 'section' => 'sejarah', 'title' => 'Sejarah Yayasan', 'sort_order' => 1, 'body' => 'Yayasan Pendidikan Islam Putra Harapan Purwokerto didirikan untuk menyelenggarakan pendidikan formal dan non-formal yang terjangkau bagi masyarakat.'],
            ['slug' => 'profil-visi-misi', 'section' => 'visi-misi', 'title' => 'Visi dan Misi', 'sort_order' => 2, 'body' => 'Visi yayasan adalah mencetak generasi yang berakhlak mulia dan berprestasi. Misi mencakup penyediaan fasilitas belajar yang layak, beasiswa, serta pengembangan karakter melalui ekstrakurikuler.'],
        ];

        foreach ($pages as $item) {
            ProfilePage::updateOrCreate(
                ['slug' => $item['slug']],
                [
                    'section' => $item['section'],
                    'title' => $item['title'],
                    'sort_order' => $item['sort_order'],
                    'excerpt' => str($item['body'])->limit(120)->value(),
                    'body' => $this->html([$item['body']]),
                    'is_published' => true,
                    'published_at' => now(),
                    'indexing_status' => 'pending',
                ],
            );
        }
    }

    /**
     * @param  list<string>  $paragraphs
     */
    private function html(array $paragraphs): string
    {
        return collect($paragraphs)
            ->map(fn (string $paragraph): string => '<p>'.e($paragraph).'</p>')
            ->implode("\n");
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function news(): array
    {
        return [
            ['slug' => 'haflah-akhirussanah-2026', 'cover_path' => '/images/portal/sd-1.jpg', 'title' => 'Haflah Akhirussanah dan Khotmil Qur’an 2026', 'unit' => 'SD Putra Harapan', 'date' => '2026-06-20', 'image_alt' => 'Siswa, guru, dan orang tua berfoto bersama di panggung Haflah Akhirussanah', 'excerpt' => 'Penutupan tahun ajaran dirayakan bersama orang tua, guru, dan siswa dengan khotmil Qur’an dan penyerahan penghargaan.', 'body' => ['Haflah Akhirussanah SD Terpadu Putra Harapan digelar di aula sekolah bersama orang tua dan wali siswa. Rangkaian acara dibuka dengan khotmil Qur’an, dilanjutkan pembacaan hasil belajar, dan penyerahan penghargaan.', 'Acara ditutup dengan doa bersama dan ramah tamah. Foto bersama di panggung menjadi penanda kelas yang naik jenjang.']],
            ['slug' => 'outdoor-learning-fmipa-unsoed', 'cover_path' => '/images/portal/smp-3.jpeg', 'title' => 'Outdoor Learning Experience: Belajar Sains di FMIPA UNSOED', 'unit' => 'SMP Boarding School', 'date' => '2026-10-14', 'image_alt' => 'Siswa SMP Boarding School mengikuti kegiatan outdoor learning di kampus', 'excerpt' => 'Siswa SMP Boarding School belajar kimia dan fisika langsung di laboratorium FMIPA UNSOED.', 'body' => ['Siswa SMP Boarding School Putra Harapan mengikuti Outdoor Learning Experience ke Fakultas Matematika dan Ilmu Pengetahuan Alam UNSOED.', 'Sepulang dari kampus, pengalaman itu diolah menjadi proyek lintas mapel.']],
            ['slug' => 'prestasi-siswa-sd', 'cover_path' => '/images/portal/sd-5.jpg', 'title' => 'Semangat Juara: Siswa SD Putra Harapan Raih Prestasi', 'unit' => 'SD Putra Harapan', 'date' => '2026-08-12', 'image_alt' => 'Siswa SD Putra Harapan memegang piala dan trofi', 'excerpt' => 'Siswa SD Terpadu Putra Harapan membawa pulang sejumlah piala dari lomba antar sekolah di Purwokerto.', 'body' => ['Siswa SD Terpadu Putra Harapan mengikuti sejumlah lomba antar sekolah di Purwokerto dan membawa pulang piala.', 'Guru pembina mendampingi latihan di luar jam belajar.']],
            ['slug' => 'bermain-belajar-paud', 'cover_path' => '/images/portal/sd-2.jpg', 'title' => 'Bermain dan Belajar: Pekan Kegiatan PAUD Putra Harapan', 'unit' => 'PAUD Putra Harapan', 'date' => '2026-09-03', 'image_alt' => 'Anak-anak PAUD Putra Harapan bermain sambil belajar', 'excerpt' => 'Anak-anak PAUD Putra Harapan menjalani pekan kegiatan bermain sambil belajar dengan pendampingan guru.', 'body' => ['PAUD Putra Harapan menggelar pekan kegiatan bermain sambil belajar. Anak-anak mengeksplorasi aktivitas sensori, bercerita, dan bernyanyi bersama guru.', 'Kegiatan ini melatih kemandirian dan kepercayaan diri anak sejak dini.']],
            ['slug' => 'sma-khidmat-akhir-semester', 'cover_path' => '/images/portal/sma-1.jpg', 'title' => 'SMA Boarding School Laksanakan Kegiatan Akhir Semester', 'unit' => 'SMA Boarding School', 'date' => '2026-12-06', 'image_alt' => 'Siswa SMA Boarding School mengikuti kegiatan akhir semester', 'excerpt' => 'Siswa SMA Boarding School menutup semester ganjil dengan kegiatan penguatan karakter dan evaluasi belajar.', 'body' => ['SMA Boarding School Putra Harapan menutup semester ganjil dengan rangkaian kegiatan penguatan karakter dan evaluasi belajar.', 'Kegiatan berlangsung di asrama dan kompleks sekolah dengan pendampingan guru dan pengasuh.']],
        ];
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function announcements(): array
    {
        return [
            ['slug' => 'penerimaan-murid-baru-2027-2028', 'title' => 'Pembukaan Penerimaan Murid Baru 2027/2028', 'unit' => 'Yayasan', 'date' => '2026-11-01', 'pinned' => true, 'excerpt' => 'Pendaftaran jenjang PAUD, SD, SMP, dan SMA Boarding School Putra Harapan dibuka.', 'body' => ['Penerimaan Murid Baru (PMB) tahun ajaran 2027/2028 dibuka untuk empat jenjang: PAUD, SD, SMP, dan SMA Boarding School Putra Harapan.', 'Informasi lebih lanjut dapat ditanyakan kepada panitia PMB.']],
            ['slug' => 'jadwal-pas-ganjil-2026-2027', 'title' => 'Jadwal Penilaian Akhir Semester Ganjil 2026/2027', 'unit' => 'Yayasan', 'date' => '2026-11-25', 'excerpt' => 'Penilaian Akhir Semester Ganjil dilaksanakan pada 1–12 Desember 2026.', 'body' => ['Penilaian Akhir Semester (PAS) Ganjil tahun ajaran 2026/2027 dilaksanakan pada 1–12 Desember 2026.', 'Siswa diharapkan hadir tepat waktu dan mengikuti tata tertib selama penilaian.']],
            ['slug' => 'libur-semester-ganjil', 'title' => 'Libur Semester Ganjil dan Awal Kegiatan Semester Genap', 'unit' => 'Yayasan', 'date' => '2026-12-18', 'excerpt' => 'Libur semester ganjil berlangsung 21 Desember 2026–2 Januari 2027.', 'body' => ['Libur semester ganjil berlangsung 21 Desember 2026 sampai 2 Januari 2027.', 'Kegiatan belajar semester genap dimulai 4 Januari 2027.']],
        ];
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function agenda(): array
    {
        return [
            ['date' => '2026-11-17', 'time' => '08.00–11.00', 'title' => 'Open House PAUD dan SD', 'location' => 'Kompleks Yayasan Putra Harapan', 'unit' => 'PAUD & SD', 'description' => 'Kunjungan kelas, perkenalan guru, dan tanya jawab bersama orang tua.'],
            ['date' => '2026-11-22', 'time' => '08.30–11.30', 'title' => 'Trial Class SMP Boarding School', 'location' => 'SMP Boarding School Putra Harapan', 'unit' => 'SMP', 'description' => 'Siswa kelas VI mencoba satu sesi belajar dan melihat kehidupan asrama.'],
            ['date' => '2026-12-05', 'time' => '19.00–21.00', 'title' => 'Mabit dan Muhasabah Akhir Semester', 'location' => 'Asrama Putra Harapan', 'unit' => 'SMP & SMA', 'description' => 'Malam bina iman dan taqwa untuk menutup semester ganjil.'],
        ];
    }
}

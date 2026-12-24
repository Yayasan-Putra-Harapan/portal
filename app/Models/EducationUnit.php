<?php

namespace App\Models;

use Database\Factories\EducationUnitFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;

/**
 * Unit pendidikan (kode MDM: TPA, PG, TK, SD, SMP, SMP_BOARDING, SMA,
 * SMA_BOARDING) displayed across the public portal.
 *
 * @property int $id
 * @property string $slug
 * @property string $level
 * @property string $name
 * @property string $ages
 * @property string $tagline
 * @property string $description
 * @property array<int, string> $programs
 * @property string|null $address
 * @property string|null $phone
 * @property string|null $email
 * @property string|null $website
 * @property string|null $photo_path
 * @property string|null $photo_alt
 * @property string|null $caption
 * @property int $sort_order
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read string|null $photo_url
 */
#[Fillable([
    'slug',
    'level',
    'name',
    'ages',
    'tagline',
    'description',
    'programs',
    'address',
    'phone',
    'email',
    'website',
    'photo_path',
    'photo_alt',
    'caption',
    'sort_order',
])]
class EducationUnit extends Model
{
    /** @use HasFactory<EducationUnitFactory> */
    use HasFactory;

    protected $table = 'education_units';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'programs' => 'array',
            'sort_order' => 'integer',
        ];
    }

    /**
     * @return Attribute<string|null, never>
     */
    protected function photoUrl(): Attribute
    {
        return Attribute::get(
            fn (): ?string => match (true) {
                $this->photo_path === null => null,
                str_starts_with($this->photo_path, '/') => $this->photo_path,
                default => Storage::disk('public')->url($this->photo_path),
            },
        );
    }

    /**
     * Units for the public portal, falling back to the seeded copy when the
     * table is still empty.
     *
     * @return list<array<string, mixed>>
     */
    public static function forPortal(): array
    {
        $units = static::query()->orderBy('sort_order')->orderBy('id')->get();

        if ($units->isEmpty()) {
            return array_map(fn (array $unit): array => [
                'slug' => $unit['slug'],
                'level' => $unit['level'],
                'name' => $unit['name'],
                'ages' => $unit['ages'],
                'tagline' => $unit['tagline'],
                'description' => $unit['description'],
                'programs' => array_values($unit['programs']),
                'address' => $unit['address'],
                'phone' => $unit['phone'],
                'email' => $unit['email'],
                'website' => $unit['website'],
                'photo' => $unit['photo_path'],
                'photoAlt' => $unit['photo_alt'],
                'caption' => $unit['caption'],
            ], static::defaults());
        }

        return array_values($units->map(fn (self $unit): array => $unit->toPublicArray())->all());
    }

    /**
     * Rows prepared for the admin editor, falling back to the defaults when
     * the table is still empty.
     *
     * @return list<array<string, mixed>>
     */
    public static function adminRows(): array
    {
        $units = static::query()->orderBy('sort_order')->orderBy('id')->get();

        if ($units->isNotEmpty()) {
            return array_values($units->map(fn (self $unit): array => $unit->toAdminArray())->all());
        }

        return array_map(fn (array $unit): array => [
            'id' => null,
            'slug' => $unit['slug'],
            'level' => $unit['level'],
            'name' => $unit['name'],
            'ages' => $unit['ages'],
            'tagline' => $unit['tagline'],
            'description' => $unit['description'],
            'programs' => array_values($unit['programs']),
            'address' => $unit['address'],
            'phone' => $unit['phone'],
            'email' => $unit['email'],
            'website' => $unit['website'],
            'photo_url' => $unit['photo_path'],
            'photo_alt' => $unit['photo_alt'],
            'caption' => $unit['caption'],
            'photo' => null,
            'remove_photo' => false,
        ], static::defaults());
    }

    /**
     * @return array<string, mixed>
     */
    public function toPublicArray(): array
    {
        return [
            'slug' => $this->slug,
            'level' => $this->level,
            'name' => $this->name,
            'ages' => $this->ages,
            'tagline' => $this->tagline,
            'description' => $this->description,
            'programs' => array_values($this->programs ?? []),
            'address' => $this->address,
            'phone' => $this->phone,
            'email' => $this->email,
            'website' => $this->website,
            'photo' => $this->photo_url ?? $this->defaultPhoto(),
            'photoAlt' => $this->photo_alt,
            'caption' => $this->caption,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function toAdminArray(): array
    {
        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'level' => $this->level,
            'name' => $this->name,
            'ages' => $this->ages,
            'tagline' => $this->tagline,
            'description' => $this->description,
            'programs' => array_values($this->programs ?? []),
            'address' => $this->address,
            'phone' => $this->phone,
            'email' => $this->email,
            'website' => $this->website,
            'photo_url' => $this->photo_url,
            'photo_alt' => $this->photo_alt,
            'caption' => $this->caption,
            'photo' => null,
            'remove_photo' => false,
        ];
    }

    private function defaultPhoto(): ?string
    {
        foreach (static::defaults() as $unit) {
            if ($unit['slug'] === $this->slug) {
                return $unit['photo_path'];
            }
        }

        return null;
    }

    /**
     * @return list<array<string, mixed>>
     */
    public static function defaults(): array
    {
        return [
            [
                'slug' => 'tpa',
                'level' => 'TPA',
                'name' => 'Taman Penitipan Anak',
                'ages' => '0–6 tahun',
                'tagline' => 'Tempat aman bertumbuh sejak dini.',
                'description' => 'Taman Penitipan Anak Putra Harapan mendampingi anak usia dini dengan pengasuhan yang hangat, bermain yang terarah, dan pembiasaan doa harian. Orang tua dapat menitipkan anak dengan tenang selama jam kerja.',
                'programs' => [
                    'Pengasuhan dan bermain terarah',
                    'Pembiasaan doa dan adab',
                    'Stimulasi motorik dan bahasa',
                    'Makan dan istirahat teratur',
                ],
                'address' => null,
                'phone' => null,
                'email' => null,
                'website' => null,
                'photo_path' => '/images/portal/sd-2.jpg',
                'photo_alt' => 'Anak-anak bermain dan belajar bersama pendamping di lingkungan Putra Harapan',
                'caption' => 'Keseharian anak di Taman Penitipan Anak Putra Harapan.',
                'sort_order' => 1,
            ],
            [
                'slug' => 'pg',
                'level' => 'PG',
                'name' => 'Playgroup Putra Harapan',
                'ages' => '3–4 tahun',
                'tagline' => 'Bermain dengan arah, bertumbuh dengan adab.',
                'description' => 'Playgroup Putra Harapan mendampingi anak usia dini lewat bermain yang terarah, pembiasaan ibadah, dan pengenalan literasi dasar. Kelas dijaga kecil agar setiap anak dikenal dan ditemani sesuai ritmenya.',
                'programs' => [
                    'Sentra bermain dan motorik',
                    'Pembiasaan doa dan wudhu',
                    'Pengenalan huruf dan angka',
                    'Hafalan surat pendek',
                ],
                'address' => 'Jl. Kompol Sumarto No. 100, Purwokerto',
                'phone' => '0281-635111',
                'email' => 'pg@putraharapan.sch.id',
                'website' => null,
                'photo_path' => '/images/portal/sd-4.jpg',
                'photo_alt' => 'Anak-anak Putra Harapan mengikuti kegiatan luar kelas dengan kereta wisata',
                'caption' => 'Kegiatan luar kelas di lingkungan Putra Harapan.',
                'sort_order' => 2,
            ],
            [
                'slug' => 'tk',
                'level' => 'TK',
                'name' => 'TK Putra Harapan',
                'ages' => '4–6 tahun',
                'tagline' => 'Menyiapkan langkah ke sekolah dasar.',
                'description' => 'TK Putra Harapan mematangkan kesiapan sekolah melalui kegiatan bermain, pengenalan huruf dan angka, serta pembiasaan ibadah dan kemandirian. Guru mendampingi setiap anak sesuai perkembangannya.',
                'programs' => [
                    'Kesiapan membaca dan berhitung',
                    'Pembiasaan doa dan wudhu',
                    'Seni, gerak, dan motorik',
                    'Hafalan surat pendek',
                ],
                'address' => 'Jl. Kompol Sumarto No. 100, Purwokerto',
                'phone' => '0281-635112',
                'email' => 'tk@putraharapan.sch.id',
                'website' => null,
                'photo_path' => '/images/portal/sd-6.jpg',
                'photo_alt' => 'Anak-anak TK Putra Harapan mengikuti kegiatan bermain sambil belajar',
                'caption' => 'Kegiatan bermain dan belajar anak TK Putra Harapan.',
                'sort_order' => 3,
            ],
            [
                'slug' => 'sd',
                'level' => 'SD',
                'name' => 'SD Putra Harapan',
                'ages' => '6–12 tahun',
                'tagline' => 'Sekolah calon pemimpin.',
                'description' => 'SD Putra Harapan menyiapkan dasar keilmuan, karakter, dan ibadah melalui pembelajaran terpadu. Budaya senyum, sapa, dan salam dijaga bersama agar anak merasa aman dan dikenal sepanjang hari.',
                'programs' => [
                    'Ekstrakurikuler olahraga dan seni',
                    'Praktik ibadah dan tahfidz',
                    'Hafalan Asmaul Husna',
                    'Budaya 3S: senyum, sapa, salam',
                ],
                'address' => 'Jl. Kompol Sumarto No. 102, Purwokerto',
                'phone' => '0281-635113',
                'email' => 'sd@putraharapan.sch.id',
                'website' => 'https://sd.putra-harapan.sch.id',
                'photo_path' => '/images/portal/sd-5.jpg',
                'photo_alt' => 'Siswa SD Putra Harapan memegang piala dan trofi',
                'caption' => 'Siswa SD Putra Harapan membawa pulang piala.',
                'sort_order' => 4,
            ],
            [
                'slug' => 'smp',
                'level' => 'SMP',
                'name' => 'SMP Putra Harapan',
                'ages' => '12–15 tahun',
                'tagline' => 'Bekal kokoh untuk jenjang berikutnya.',
                'description' => 'SMP Putra Harapan memadukan kurikulum nasional, pembinaan karakter, dan pembelajaran aktif. Literasi, numerasi, dan kemandirian dirawat lewat ritme harian yang tertata.',
                'programs' => [
                    'Literasi numerasi lintas mapel',
                    'Pembinaan karakter dan kepemimpinan',
                    'Pramuka, panahan, dan PBB',
                    'Kunjungan kampus dan outdoor learning',
                ],
                'address' => 'Jl. Dr. Soeparno No. 45, Purwokerto',
                'phone' => '0281-635114',
                'email' => 'smp@putraharapan.sch.id',
                'website' => 'https://smp.putra-harapan.sch.id',
                'photo_path' => '/images/portal/smp-1.jpeg',
                'photo_alt' => 'Siswa SMP Putra Harapan mengikuti kegiatan belajar di sekolah',
                'caption' => 'Kegiatan belajar siswa SMP Putra Harapan.',
                'sort_order' => 5,
            ],
            [
                'slug' => 'smp-boarding',
                'level' => 'SMP Boarding',
                'name' => 'SMP Boarding School Putra Harapan',
                'ages' => '12–15 tahun',
                'tagline' => 'Boarding school dengan akar karakter.',
                'description' => 'SMP Boarding School Putra Harapan memadukan kurikulum nasional, pendampingan asrama, dan pengalaman belajar di luar kelas. Literasi, numerasi, dan kemandirian dirawat lewat ritme harian yang tertata.',
                'programs' => [
                    'Boarding school dan pendampingan 24 jam',
                    'Literasi numerasi lintas mapel',
                    'Outdoor learning dan kunjungan kampus',
                    'Pramuka, panahan, dan PBB',
                ],
                'address' => 'Pancurawis',
                'phone' => '0281-635111',
                'email' => 'smpboarding@putraharapan.sch.id',
                'website' => null,
                'photo_path' => '/images/portal/smp-3.jpeg',
                'photo_alt' => 'Siswa SMP Boarding School belajar di FMIPA UNSOED',
                'caption' => 'Outdoor Learning Experience siswa SMP Boarding School di FMIPA UNSOED.',
                'sort_order' => 6,
            ],
            [
                'slug' => 'sma',
                'level' => 'SMA',
                'name' => 'SMA Putra Harapan',
                'ages' => '15–18 tahun',
                'tagline' => 'Menyiapkan langkah ke perguruan tinggi.',
                'description' => 'SMA Putra Harapan menyiapkan siswa untuk studi lanjut dan hidup mandiri. Pembinaan akademik, riset, kepemimpinan, dan ibadah berjalan bersama dalam pembinaan yang terarah.',
                'programs' => [
                    'Riset, olimpiade, dan literasi ilmiah',
                    'Kepemimpinan dan organisasi siswa',
                    'Coding, tataboga, dan tapak suci',
                    'Khotmil Qur’an dan penguatan ibadah',
                ],
                'address' => 'Jl. Dr. Soeparno No. 47, Purwokerto',
                'phone' => '0281-635115',
                'email' => 'sma@putraharapan.sch.id',
                'website' => 'https://sma.putra-harapan.sch.id',
                'photo_path' => '/images/portal/sma-2.jpg',
                'photo_alt' => 'Siswa SMA Putra Harapan mengikuti kegiatan belajar di sekolah',
                'caption' => 'Kegiatan belajar siswa SMA Putra Harapan.',
                'sort_order' => 7,
            ],
            [
                'slug' => 'sma-boarding',
                'level' => 'SMA Boarding',
                'name' => 'SMA Boarding School Putra Harapan',
                'ages' => '15–18 tahun',
                'tagline' => 'Asrama terarah, prestasi terjaga.',
                'description' => 'SMA Boarding School Putra Harapan menyiapkan siswa untuk studi lanjut dan hidup mandiri. Pembinaan akademik, riset, kepemimpinan, dan ibadah berjalan dalam satu asrama yang terarah.',
                'programs' => [
                    'Boarding school dan pembinaan karier',
                    'Riset, olimpiade, dan literasi ilmiah',
                    'Coding, tataboga, dan tapak suci',
                    'Khotmil Qur’an dan kepemimpinan siswa',
                ],
                'address' => 'Jl. Raya Baturraden KM 7, Purwokerto',
                'phone' => '0281-635116',
                'email' => 'smaboarding@putraharapan.sch.id',
                'website' => null,
                'photo_path' => '/images/portal/sma-1.jpg',
                'photo_alt' => 'Siswa SMA Boarding School mengikuti Khotmil Qur’an dengan pakaian adat',
                'caption' => 'Khotmil Qur’an angkatan XI SMA Boarding School.',
                'sort_order' => 8,
            ],
        ];
    }
}

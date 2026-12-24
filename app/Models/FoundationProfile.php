<?php

namespace App\Models;

use Database\Factories\FoundationProfileFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * Singleton content for the public "Tentang Yayasan" page. A missing row
 * falls back to the copy baked into defaults().
 *
 * @property int $id
 * @property string $heading
 * @property array<int, string> $intro_paragraphs
 * @property string $vision
 * @property array<int, string> $missions
 * @property array<int, array{title: string, description: string}> $values
 * @property array<int, array{name: string, role: string}> $board_members
 * @property string|null $facilities_intro
 * @property array<int, string> $facilities
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'heading',
    'intro_paragraphs',
    'vision',
    'missions',
    'values',
    'board_members',
    'facilities_intro',
    'facilities',
])]
class FoundationProfile extends Model
{
    /** @use HasFactory<FoundationProfileFactory> */
    use HasFactory;

    protected $table = 'foundation_profiles';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'intro_paragraphs' => 'array',
            'missions' => 'array',
            'values' => 'array',
            'board_members' => 'array',
            'facilities' => 'array',
        ];
    }

    /**
     * The saved profile, or an unsaved instance holding the default copy.
     */
    public static function current(): self
    {
        return static::query()->oldest('id')->first() ?? new self(self::defaults());
    }

    /**
     * @return array{heading: string, intro_paragraphs: list<string>, vision: string, missions: list<string>, values: list<array{title: string, description: string}>, board_members: list<array{name: string, role: string}>, facilities_intro: string|null, facilities: list<string>}
     */
    public static function defaults(): array
    {
        return [
            'heading' => 'Berawal dari satu lingkaran pembinaan.',
            'intro_paragraphs' => [
                'Yayasan Pendidikan Islam Putra Harapan berdiri di Purwokerto Barat di bawah naungan Yayasan Islam Abdul Mukti Purwokerto. Lembaga ini tumbuh dari pendidikan usia dini dan sekolah dasar, lalu menambah jenjang menengah dengan model boarding school.',
                'Hari ini enam unit berjalan bersama: TPA, PG, TK, SD, SMP, dan SMA. SMP dan SMA juga membuka pilihan boarding. Masing-masing punya kepala sekolah dan ritme hariannya sendiri, tetapi kurikulum karakter, pembiasaan ibadah, dan komunikasi dengan orang tua dirawat dalam satu arah.',
                'Yayasan tidak mengejar perubahan yang tergesa-gesa. Yang dijaga adalah hal-hal yang berulang: guru mengenal siswa, orang tua tahu perkembangan anak, dan setiap jenjang menyiapkan langkah berikutnya.',
            ],
            'vision' => 'Menjadi lembaga pendidikan Islam yang menyemai calon pemimpin: bertaqwa, berilmu, beramal, dan berakhlak mulia.',
            'missions' => [
                'Menyelenggarakan pendidikan Islam yang utuh dari usia dini hingga SMA dalam satu lingkaran pembinaan.',
                'Menguatkan karakter, ibadah, dan kepemimpinan melalui pembiasaan harian di sekolah dan asrama.',
                'Mengembangkan literasi, numerasi, sains, dan teknologi sesuai tahap perkembangan siswa.',
                'Membangun kemitraan dengan orang tua dan masyarakat untuk pendidikan yang berkelanjutan.',
            ],
            'values' => [
                [
                    'title' => 'Bertaqwa',
                    'description' => 'Ibadah dan adab dibiasakan setiap hari, bukan hanya diajarkan di kelas.',
                ],
                [
                    'title' => 'Berilmu',
                    'description' => 'Literasi, numerasi, dan rasa ingin tahu dirawat sejak usia dini.',
                ],
                [
                    'title' => 'Beramal',
                    'description' => 'Belajar diarahkan pada manfaat: kerja kelompok, pelayanan, dan kepedulian.',
                ],
                [
                    'title' => 'Berakhlak mulia',
                    'description' => 'Senyum, sapa, dan salam menjadi kebiasaan yang dijaga bersama.',
                ],
            ],
            'board_members' => [
                ['name' => 'KH. Ahmad Fauzi', 'role' => 'Ketua yayasan'],
                ['name' => 'Hj. Siti Aminah, S.Pd.', 'role' => 'Sekretaris'],
                ['name' => 'H. Muhammad Ridwan, S.E.', 'role' => 'Bendahara'],
                ['name' => 'Ust. Zainal Arifin, S.Ag.', 'role' => 'Bidang pendidikan'],
                ['name' => 'H. Sulaiman Hadi', 'role' => 'Bidang sarana dan prasarana'],
                ['name' => 'Ust. Fathur Rahman, S.Pd.', 'role' => 'Bidang kesiswaan'],
            ],
            'facilities_intro' => 'Sarana dipakai bergantian antarjenjang dan dirawat bersama. Asrama menjadi bagian keseharian siswa SMP dan SMA yang mengikuti boarding.',
            'facilities' => [
                'Masjid dan aula serbaguna',
                'Asrama putra dan putri untuk SMP–SMA',
                'Perpustakaan dan ruang baca',
                'Laboratorium komputer dan sains',
                'Lapangan olahraga dan area bermain',
                'Ruang kelas dengan pendampingan wali kelas',
            ],
        ];
    }

    public function visionAndMissionText(): string
    {
        return "Visi yayasan: {$this->vision}\nMisi yayasan: ".implode(' ', $this->missions ?? []);
    }

    /**
     * Typed payload shared by the admin form and the public page.
     *
     * @return array{heading: string, intro_paragraphs: list<string>, vision: string, missions: list<string>, values: list<array{title: string, description: string}>, board_members: list<array{name: string, role: string}>, facilities_intro: string|null, facilities: list<string>}
     */
    public function toContent(): array
    {
        return [
            'heading' => $this->heading,
            'intro_paragraphs' => array_values($this->intro_paragraphs ?? []),
            'vision' => $this->vision,
            'missions' => array_values($this->missions ?? []),
            'values' => array_values($this->values ?? []),
            'board_members' => array_values($this->board_members ?? []),
            'facilities_intro' => $this->facilities_intro,
            'facilities' => array_values($this->facilities ?? []),
        ];
    }
}

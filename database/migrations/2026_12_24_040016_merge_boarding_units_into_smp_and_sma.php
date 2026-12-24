<?php

use App\Models\EducationUnit;
use App\Models\FoundationProfile;
use App\Models\Program;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    private const BOARDING_PROGRAM = 'Pilihan boarding (tinggal di asrama)';

    /**
     * Boarding is an option at SMP and SMA, not a unit of its own. Models are
     * used so the chatbot knowledge is synced along with the content.
     */
    public function up(): void
    {
        EducationUnit::query()
            ->whereIn('slug', ['smp-boarding', 'sma-boarding'])
            ->get()
            ->each(fn (EducationUnit $unit) => $unit->delete());

        EducationUnit::query()
            ->whereIn('slug', ['smp', 'sma'])
            ->get()
            ->reject(fn (EducationUnit $unit): bool => in_array(self::BOARDING_PROGRAM, $unit->programs, true))
            ->each(fn (EducationUnit $unit) => $unit->update([
                'programs' => [self::BOARDING_PROGRAM, ...$unit->programs],
            ]));

        Program::query()
            ->where('unit', 'SMP Boarding · SMA Boarding')
            ->get()
            ->each(fn (Program $program) => $program->update(['unit' => 'SMP · SMA']));

        FoundationProfile::query()
            ->get()
            ->each(fn (FoundationProfile $profile) => $profile->update([
                'intro_paragraphs' => array_map($this->withoutBoardingUnits(...), $profile->intro_paragraphs),
                'facilities_intro' => $this->withoutBoardingUnits((string) $profile->facilities_intro) ?: null,
            ]));
    }

    /**
     * Only the original wording is replaced; text edited by an admin stays.
     */
    private function withoutBoardingUnits(string $text): string
    {
        return str_replace([
            'Hari ini delapan unit berjalan bersama: TPA, PG, TK, SD, SMP, SMP Boarding, SMA, dan SMA Boarding School.',
            'Asrama menjadi bagian keseharian SMP dan SMA Boarding School.',
        ], [
            'Hari ini enam unit berjalan bersama: TPA, PG, TK, SD, SMP, dan SMA. SMP dan SMA juga membuka pilihan boarding.',
            'Asrama menjadi bagian keseharian siswa SMP dan SMA yang mengikuti boarding.',
        ], $text);
    }
};

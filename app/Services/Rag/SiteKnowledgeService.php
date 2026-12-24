<?php

namespace App\Services\Rag;

use App\Models\ContactSetting;
use App\Models\EducationUnit;
use App\Models\FoundationProfile;

/**
 * Turns the locally managed site settings (contact, education units, and
 * foundation profile) into documents the chatbot can search.
 */
class SiteKnowledgeService
{
    public const CONTENT_TYPE = 'site';

    /**
     * @return list<array{key: string, title: string, category: string, text: string}>
     */
    public function documents(): array
    {
        return [
            $this->contactDocument(),
            ...$this->unitDocuments(),
            ...$this->foundationDocuments(),
        ];
    }

    /**
     * @return array{key: string, title: string, category: string, text: string}
     */
    private function contactDocument(): array
    {
        $contact = ContactSetting::current();

        return $this->document('contact', 'Kontak dan Alamat Yayasan', 'Kontak', [
            "Alamat kantor: {$contact->office}",
            "Telepon kantor: {$contact->phone}",
            "WhatsApp atau telepon pendaftaran murid baru (PPDB): {$contact->ppdb_phone}",
            "Email: {$contact->email}",
            "Jam layanan: {$contact->hours}",
            "Situs pendaftaran online (PPDB): {$contact->ppdb_url}",
        ]);
    }

    /**
     * @return list<array{key: string, title: string, category: string, text: string}>
     */
    private function unitDocuments(): array
    {
        $units = EducationUnit::forPortal();

        $overview = $this->document('units', 'Daftar Jenjang dan Unit Pendidikan', 'Unit Pendidikan', [
            'Yayasan memiliki '.count($units).' unit pendidikan:',
            ...array_map(fn (array $unit): string => "- {$unit['name']} ({$unit['level']}), usia {$unit['ages']}", $units),
            'SMP dan SMA juga membuka pilihan boarding (tinggal di asrama). Boarding bukan unit pendidikan tersendiri.',
        ]);

        return [$overview, ...array_map(fn (array $unit): array => $this->document(
            "unit_{$unit['slug']}",
            $unit['name'],
            'Unit Pendidikan',
            [
                "Jenjang: {$unit['level']}. Usia siswa: {$unit['ages']}.",
                $unit['description'],
                'Program unggulan: '.implode('; ', $unit['programs']),
                $unit['address'] ? "Alamat: {$unit['address']}" : null,
                $unit['phone'] ? "Telepon: {$unit['phone']}" : null,
                $unit['email'] ? "Email: {$unit['email']}" : null,
                $unit['website'] ? "Situs web: {$unit['website']}" : null,
            ],
        ), $units)];
    }

    /**
     * Vision and mission are left out because the "Visi dan Misi" profile page
     * already indexes them from this same record.
     *
     * @return list<array{key: string, title: string, category: string, text: string}>
     */
    private function foundationDocuments(): array
    {
        $profile = FoundationProfile::current()->toContent();

        return [
            $this->document('foundation_about', 'Tentang Yayasan', 'Profil', $profile['intro_paragraphs']),
            $this->document('foundation_values', 'Nilai-nilai Yayasan', 'Profil', array_map(
                fn (array $value): string => "- {$value['title']}: {$value['description']}",
                $profile['values'],
            )),
            $this->document('foundation_board', 'Susunan Pengurus Yayasan', 'Profil', array_map(
                fn (array $member): string => "- {$member['role']}: {$member['name']}",
                $profile['board_members'],
            )),
            $this->document('foundation_facilities', 'Fasilitas dan Sarana', 'Profil', [
                $profile['facilities_intro'],
                ...array_map(fn (string $facility): string => "- {$facility}", $profile['facilities']),
            ]),
        ];
    }

    /**
     * @param  array<int, string|null>  $lines
     * @return array{key: string, title: string, category: string, text: string}
     */
    private function document(string $key, string $title, string $category, array $lines): array
    {
        $body = implode("\n", array_filter($lines));

        return [
            'key' => self::CONTENT_TYPE."_{$key}",
            'title' => $title,
            'category' => $category,
            'text' => 'Kategori: '.mb_strtoupper($category)."\nJudul: {$title}\nIsi Informasi: {$body}",
        ];
    }
}

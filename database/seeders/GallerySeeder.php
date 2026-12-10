<?php

namespace Database\Seeders;

use App\Models\GalleryItem;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class GallerySeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        $items = [
            [
                'type' => 'video',
                'title' => 'Profil singkat Yayasan Putra Harapan',
                'caption' => 'Sorotan kegiatan dan fasilitas Putra Harapan.',
                'youtube_id' => 'dQw4w9WgXcQ',
                'sort_order' => 1,
            ],
            [
                'type' => 'image',
                'title' => 'Kegiatan belajar siswa SD Terpadu Putra Harapan',
                'caption' => null,
                'image_path' => '/images/portal/sd-1.jpg',
                'sort_order' => 2,
            ],
            [
                'type' => 'image',
                'title' => 'Siswa SMP Boarding School belajar di FMIPA UNSOED',
                'caption' => null,
                'image_path' => '/images/portal/smp-3.jpeg',
                'sort_order' => 3,
            ],
            [
                'type' => 'image',
                'title' => 'Khotmil Qur’an angkatan XI SMA Boarding School',
                'caption' => null,
                'image_path' => '/images/portal/sma-1.jpg',
                'sort_order' => 4,
            ],
            [
                'type' => 'image',
                'title' => 'Siswa SD Putra Harapan memegang piala dan trofi',
                'caption' => null,
                'image_path' => '/images/portal/sd-5.jpg',
                'sort_order' => 5,
            ],
        ];

        foreach ($items as $item) {
            GalleryItem::updateOrCreate(
                ['title' => $item['title']],
                [
                    ...$item,
                    'is_published' => true,
                ],
            );
        }
    }
}

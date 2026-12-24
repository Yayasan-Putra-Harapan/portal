<?php

namespace App\Console\Commands;

use App\Services\CoverImageService;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;

#[Signature('portal:optimize-images')]
#[Description('Buat salinan WebP ringan untuk foto portal dan foto unggahan yang belum memilikinya')]
class OptimizePortalImages extends Command
{
    public function handle(CoverImageService $images): int
    {
        $disk = Storage::disk('public');
        $folders = [
            public_path('images/portal'),
            ...array_map($disk->path(...), ['covers', 'gallery', 'units']),
        ];
        $created = 0;

        foreach ($folders as $folder) {
            foreach (glob($folder.'/*.*') ?: [] as $file) {
                if ($images->isOriginal($file)) {
                    $created += $images->createVariants($file);
                }
            }
        }

        $this->info("{$created} salinan foto dibuat.");

        return self::SUCCESS;
    }
}

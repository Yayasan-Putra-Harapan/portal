<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

class CoverImageService
{
    /** Widths of the WebP copies; keep in step with `image-variants.ts`. */
    public const VARIANT_WIDTHS = [480, 800, 1200];

    /**
     * Store an uploaded cover image, downscaled to a sane max width so the
     * portal never ships multi-megapixel originals. Returns the stored path.
     */
    public function store(UploadedFile $file, string $directory = 'covers'): string
    {
        $extension = $file->extension() ?: 'jpg';
        $name = Str::random(24).'.'.$extension;
        $path = trim($directory, '/').'/'.$name;
        $disk = Storage::disk('public');

        if (! function_exists('imagecreatetruecolor')) {
            $stored = $file->storeAs(trim($directory, '/'), $name, 'public');
            $this->assertStored($stored);

            return $path;
        }

        $resized = $this->resize($file, maxWidth: 1600, maxHeight: 1600);

        $disk->put($path, $resized);
        $this->createVariants($disk->path($path));

        return $path;
    }

    public function delete(?string $path): void
    {
        if ($path) {
            Storage::disk('public')->delete([
                $path,
                ...array_map(fn (int $width): string => $this->variantPath($path, $width), self::VARIANT_WIDTHS),
            ]);
        }
    }

    /**
     * Write the missing WebP copies next to an image and return how many were
     * made. Copies are never wider than the image itself.
     */
    public function createVariants(string $file): int
    {
        $missing = array_filter(
            self::VARIANT_WIDTHS,
            fn (int $width): bool => ! is_file($this->variantPath($file, $width)),
        );

        if ($missing === [] || ! function_exists('imagewebp')) {
            return 0;
        }

        $source = @imagecreatefromstring((string) file_get_contents($file));

        if ($source === false) {
            return 0;
        }

        imagepalettetotruecolor($source);
        $created = 0;

        foreach ($missing as $width) {
            $scaled = imagescale($source, min($width, imagesx($source)), -1, IMG_BICUBIC);

            if ($scaled === false) {
                continue;
            }

            imagesavealpha($scaled, true);

            if (imagewebp($scaled, $this->variantPath($file, $width), 76)) {
                $created++;
            }
        }

        return $created;
    }

    /**
     * Whether a file is a photo itself, and not one of its WebP copies.
     */
    public function isOriginal(string $file): bool
    {
        $isCopy = preg_match('/-('.implode('|', self::VARIANT_WIDTHS).')\.webp$/', $file) === 1;

        return ! $isCopy && preg_match('/\.(jpe?g|png|webp)$/i', $file) === 1;
    }

    /**
     * `photo.jpg` becomes `photo-480.webp`.
     */
    private function variantPath(string $path, int $width): string
    {
        return preg_replace('/\.[^.\/\\\\]+$/', '', $path)."-{$width}.webp";
    }

    /**
     * Scale an image down to fit within the given bounds without enlarging it.
     * Falls back to the original bytes if the format cannot be processed.
     */
    private function resize(UploadedFile $file, int $maxWidth, int $maxHeight): string
    {
        $mime = (string) $file->getMimeType();
        $contents = (string) file_get_contents($file->getRealPath());

        $source = match ($mime) {
            'image/jpeg', 'image/jpg' => @imagecreatefromstring($contents),
            'image/png' => @imagecreatefromstring($contents),
            'image/webp' => function_exists('imagecreatefromwebp') ? @imagecreatefromwebp($file->getRealPath()) : false,
            default => false,
        };

        if ($source === false) {
            return $contents;
        }

        $width = imagesx($source);
        $height = imagesy($source);
        $ratio = min($maxWidth / $width, $maxHeight / $height, 1);
        $newWidth = max(1, (int) round($width * $ratio));
        $newHeight = max(1, (int) round($height * $ratio));

        $canvas = imagecreatetruecolor($newWidth, $newHeight);

        if ($mime === 'image/png' || $mime === 'image/webp') {
            imagealphablending($canvas, false);
            imagesavealpha($canvas, true);
            $transparent = imagecolorallocatealpha($canvas, 255, 255, 255, 127);

            if ($transparent !== false) {
                imagefilledrectangle($canvas, 0, 0, $newWidth, $newHeight, $transparent);
            }
        }

        imagecopyresampled($canvas, $source, 0, 0, 0, 0, $newWidth, $newHeight, $width, $height);

        ob_start();

        match ($mime) {
            'image/png' => imagepng($canvas, null, 6),
            'image/webp' => function_exists('imagewebp') ? imagewebp($canvas, null, 82) : imagejpeg($canvas, null, 82),
            default => imagejpeg($canvas, null, 82),
        };

        $output = (string) ob_get_clean();

        imagedestroy($source);
        imagedestroy($canvas);

        return $output;
    }

    private function assertStored(string|false $stored): void
    {
        if ($stored === false) {
            throw new RuntimeException('Gagal menyimpan gambar cover.');
        }
    }
}

<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

class CoverImageService
{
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

        return $path;
    }

    public function delete(?string $path): void
    {
        if ($path) {
            Storage::disk('public')->delete($path);
        }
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

<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Tests\TestCase;

class ValidationMessageTest extends TestCase
{
    use RefreshDatabase;

    public function test_content_form_errors_are_shown_in_indonesian_with_the_form_labels(): void
    {
        $this->actingAs(User::factory()->create())
            ->post(route('admin.programs.store'), [
                'title' => '',
                'slug' => 'Slug Tidak Valid!',
                'excerpt' => str_repeat('r', 501),
                'body' => '',
                'sort_order' => '10000',
            ])
            ->assertSessionHasErrors([
                'title' => 'Judul wajib diisi.',
                'slug' => 'Format slug tidak valid.',
                'excerpt' => 'Ringkasan maksimal 500 karakter.',
                'body' => 'Isi wajib diisi.',
                'sort_order' => 'Urutan maksimal 9999.',
            ]);
    }

    public function test_gallery_errors_explain_the_photo_requirements_in_indonesian(): void
    {
        $this->actingAs(User::factory()->create());

        $this->post(route('admin.gallery.store'), ['type' => 'image', 'title' => 'Pramuka'])
            ->assertSessionHasErrors(['image' => 'Foto wajib diisi jika jenis adalah foto.']);

        $this->post(route('admin.gallery.store'), [
            'type' => 'image',
            'title' => 'Pramuka',
            'image' => UploadedFile::fake()->image('kecil.jpg', 399, 300),
        ])->assertSessionHasErrors(['image' => 'Dimensi foto minimal 400 x 300 piksel.']);

        $this->post(route('admin.gallery.store'), [
            'type' => 'image',
            'title' => 'Pramuka',
            'image' => UploadedFile::fake()->image('besar.jpg', 800, 600)->size(4097),
        ])->assertSessionHasErrors(['image' => 'Ukuran foto maksimal 4096 kilobita.']);
    }

    public function test_public_feedback_errors_are_shown_in_indonesian(): void
    {
        $this->post(route('public.feedback.store'), ['isi_masukan' => 'Pendek'])
            ->assertSessionHasErrors([
                'nama_pengirim' => 'Nama wajib diisi.',
                'isi_masukan' => 'Isi masukan minimal 10 karakter.',
            ]);
    }
}

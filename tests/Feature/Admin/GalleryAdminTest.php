<?php

namespace Tests\Feature\Admin;

use App\Models\GalleryItem;
use App\Models\User;
use App\Services\CoverImageService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class GalleryAdminTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_from_the_gallery(): void
    {
        $this->get(route('admin.gallery.index'))->assertRedirect(route('login'));
    }

    public function test_admin_can_view_the_gallery_index(): void
    {
        GalleryItem::factory()->count(2)->create();

        $this->actingAs(User::factory()->create())
            ->get(route('admin.gallery.index'))
            ->assertOk();
    }

    public function test_admin_can_create_an_image_item(): void
    {
        Storage::fake('public');

        $this->actingAs(User::factory()->create())
            ->post(route('admin.gallery.store'), [
                'type' => 'image',
                'title' => 'Kegiatan Pramuka',
                'caption' => 'Foto kegiatan pramuka.',
                'image' => UploadedFile::fake()->image('pramuka.jpg', 800, 600),
                'is_published' => '1',
                'sort_order' => '3',
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('admin.gallery.index'));

        $item = GalleryItem::query()->sole();

        $this->assertSame('image', $item->type);
        $this->assertNotNull($item->image_path);
        $this->assertNotNull($item->image_url);
        Storage::disk('public')->assertExists($item->image_path);

        $copies = array_map(
            fn (int $width): string => substr($item->image_path, 0, -4)."-{$width}.webp",
            CoverImageService::VARIANT_WIDTHS,
        );
        Storage::disk('public')->assertExists($copies);

        $this->delete(route('admin.gallery.destroy', $item));
        Storage::disk('public')->assertMissing([$item->image_path, ...$copies]);
    }

    public function test_admin_can_create_a_video_item(): void
    {
        $this->actingAs(User::factory()->create())
            ->post(route('admin.gallery.store'), [
                'type' => 'video',
                'title' => 'Video Profil',
                'youtube_id' => 'dQw4w9WgXcQ',
                'is_published' => '1',
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('admin.gallery.index'));

        $this->assertDatabaseHas('gallery_items', [
            'type' => 'video',
            'youtube_id' => 'dQw4w9WgXcQ',
        ]);
    }

    public function test_image_type_requires_an_image_and_video_requires_youtube_id(): void
    {
        $this->actingAs(User::factory()->create())
            ->post(route('admin.gallery.store'), [
                'type' => 'image',
                'title' => 'Tanpa Foto',
                'is_published' => '1',
            ])
            ->assertSessionHasErrors('image');

        $this->post(route('admin.gallery.store'), [
            'type' => 'video',
            'title' => 'Tanpa Video',
            'is_published' => '1',
        ])->assertSessionHasErrors('youtube_id');

        $this->assertSame(0, GalleryItem::query()->count());
    }

    public function test_updating_an_image_item_without_a_new_upload_keeps_the_stored_image(): void
    {
        $item = GalleryItem::factory()->create(['image_path' => '/images/portal/sd-1.jpg']);

        $this->actingAs(User::factory()->create())
            ->put(route('admin.gallery.update', $item), [
                'type' => 'image',
                'title' => 'Judul Baru',
                'caption' => '',
                'is_published' => '1',
                'sort_order' => '2',
                'remove_image' => '0',
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('admin.gallery.index'));

        $item->refresh();

        $this->assertSame('Judul Baru', $item->title);
        $this->assertSame('/images/portal/sd-1.jpg', $item->image_path);
    }

    public function test_admin_can_update_and_delete_a_gallery_item(): void
    {
        $item = GalleryItem::factory()->video('abcd1234')->create();

        $this->actingAs(User::factory()->create())
            ->put(route('admin.gallery.update', $item), [
                'type' => 'video',
                'title' => 'Judul Baru',
                'youtube_id' => 'abcd1234',
                'is_published' => '0',
                'sort_order' => '9',
            ])
            ->assertRedirect(route('admin.gallery.index'));

        $item->refresh();

        $this->assertSame('Judul Baru', $item->title);
        $this->assertFalse($item->is_published);
        $this->assertSame(9, $item->sort_order);

        $this->delete(route('admin.gallery.destroy', $item))
            ->assertRedirect(route('admin.gallery.index'));

        $this->assertDatabaseMissing('gallery_items', ['id' => $item->id]);
    }

    public function test_home_receives_published_gallery_items(): void
    {
        GalleryItem::factory()->create(['title' => 'Foto A', 'image_path' => '/images/portal/sd-1.jpg']);
        GalleryItem::factory()->create(['title' => 'Draf', 'image_path' => '/x.jpg', 'is_published' => false]);

        $this->get(route('home'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('public/home')
                ->has('gallery', 1)
                ->where('gallery.0.alt', 'Foto A'));
    }

    public function test_home_shows_at_most_five_items_while_gallery_page_shows_all(): void
    {
        GalleryItem::factory()->count(7)->create(['image_path' => '/images/portal/sd-1.jpg']);

        $this->get(route('home'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->has('gallery', 5));

        $this->get(route('public.galeri'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('public/gallery')
                ->has('items', 7));
    }
}

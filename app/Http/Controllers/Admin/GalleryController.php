<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\GalleryItem;
use App\Services\CoverImageService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class GalleryController extends Controller
{
    public function __construct(private readonly CoverImageService $images) {}

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('q', ''));
        $type = $request->query('type');

        $items = GalleryItem::query()
            ->when($search !== '', fn ($query) => $query->where('title', 'like', "%{$search}%"))
            ->when(in_array($type, ['image', 'video'], true), fn ($query) => $query->where('type', $type))
            ->orderBy('sort_order')
            ->orderByDesc('id')
            ->paginate(24)
            ->withQueryString()
            ->through(fn (GalleryItem $item): array => $this->toRow($item));

        return Inertia::render('admin/gallery/index', [
            'items' => $items,
            'filters' => ['q' => $search, 'type' => $type],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('admin/gallery/create');
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validateData($request);

        $item = GalleryItem::create($this->attributes($data));

        if ($request->hasFile('image')) {
            $item->update(['image_path' => $this->images->store($request->file('image'), 'gallery')]);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Item galeri ditambahkan.']);

        return to_route('admin.gallery.index');
    }

    public function edit(GalleryItem $gallery): Response
    {
        return Inertia::render('admin/gallery/edit', [
            'item' => [
                ...$this->toRow($gallery),
                'remove_image' => false,
            ],
        ]);
    }

    public function update(Request $request, GalleryItem $gallery): RedirectResponse
    {
        $data = $this->validateData($request, $gallery);
        $oldImage = $gallery->image_path;

        $gallery->update($this->attributes($data));

        if ($request->hasFile('image')) {
            $this->images->delete($oldImage);
            $gallery->update(['image_path' => $this->images->store($request->file('image'), 'gallery')]);
        } elseif ($data['remove_image'] ?? false) {
            $this->images->delete($oldImage);
            $gallery->update(['image_path' => null]);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Item galeri diperbarui.']);

        return to_route('admin.gallery.index');
    }

    public function destroy(GalleryItem $gallery): RedirectResponse
    {
        $this->images->delete($gallery->image_path);
        $gallery->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Item galeri dihapus.']);

        return to_route('admin.gallery.index');
    }

    /**
     * @return array<string, mixed>
     */
    private function validateData(Request $request, ?GalleryItem $existing = null): array
    {
        $request->merge([
            'is_published' => $request->boolean('is_published'),
            'remove_image' => $request->boolean('remove_image'),
        ]);

        $hasStoredImage = $existing?->image_path !== null && ! $request->boolean('remove_image');

        $imageRules = [
            'nullable',
            'image',
            'mimes:jpg,jpeg,png,webp',
            'max:4096',
            'dimensions:min_width=400,min_height=300',
        ];

        // On create, an image is mandatory for the "image" type. On update, a
        // new upload is only required when there is no stored image (or the
        // existing one is being removed).
        if (! $hasStoredImage) {
            $imageRules[] = 'required_if:type,image';
        }

        return $request->validate([
            'type' => ['required', Rule::in(['image', 'video'])],
            'title' => ['required', 'string', 'max:255'],
            'caption' => ['nullable', 'string', 'max:500'],
            'image' => $imageRules,
            'youtube_id' => [
                'nullable',
                'required_if:type,video',
                'string',
                'regex:/^[A-Za-z0-9_-]{6,40}$/',
            ],
            'is_published' => ['required', 'boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:9999'],
            'remove_image' => ['nullable', 'boolean'],
        ]);
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function attributes(array $data): array
    {
        $isVideo = $data['type'] === 'video';

        return [
            'type' => $data['type'],
            'title' => $data['title'],
            'caption' => $data['caption'] ?? null,
            'youtube_id' => $isVideo ? $data['youtube_id'] : null,
            'is_published' => (bool) $data['is_published'],
            'sort_order' => (int) ($data['sort_order'] ?? 0),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function toRow(GalleryItem $item): array
    {
        return [
            'id' => $item->id,
            'type' => $item->type,
            'title' => $item->title,
            'caption' => $item->caption,
            'image_url' => $item->image_url,
            'youtube_id' => $item->youtube_id,
            'thumbnail' => $item->type === 'video'
                ? ($item->youtube_id ? "https://i.ytimg.com/vi/{$item->youtube_id}/hqdefault.jpg" : null)
                : $item->image_url,
            'is_published' => $item->is_published,
            'sort_order' => $item->sort_order,
            'updated_at' => $item->updated_at?->toIso8601String(),
        ];
    }
}

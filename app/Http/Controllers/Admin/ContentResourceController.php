<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Jobs\DeleteContentVectorJob;
use App\Jobs\SyncContentVectorJob;
use App\Models\Concerns\IndexableContent;
use App\Services\CoverImageService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Shared CRUD pipeline for every editorial resource. Concrete controllers only
 * describe their model, route/view naming and the extra columns that make each
 * table different; the list/create/edit/update/destroy flow lives here once.
 *
 * @template TModel of Model&IndexableContent
 */
abstract class ContentResourceController extends Controller
{
    public function __construct(protected readonly CoverImageService $covers) {}

    /**
     * @return class-string<TModel>
     */
    abstract protected function model(): string;

    /**
     * View directory under resources/js/pages/admin (e.g. "news").
     */
    abstract protected function viewDir(): string;

    /**
     * Named-route prefix (e.g. "admin.programs").
     */
    abstract protected function routeName(): string;

    abstract protected function label(): string;

    /**
     * Whether this resource stores a cover image.
     */
    protected function hasCover(): bool
    {
        return false;
    }

    /**
     * Shortest accepted body, counted without HTML tags.
     */
    protected function minBodyLength(): int
    {
        return 20;
    }

    /**
     * Extra columns unique to this type (agenda datetime, program level, …).
     *
     * @return array<string, mixed>
     */
    protected function extraRules(): array
    {
        return [];
    }

    /**
     * Map validated input to the extra model attributes.
     *
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    protected function extraAttributes(array $data): array
    {
        return [];
    }

    /**
     * Extra fields serialised to the admin form and list row.
     *
     * @param  TModel  $model
     * @return array<string, mixed>
     */
    protected function extraRow(Model $model): array
    {
        return [];
    }

    /**
     * Default values for the extra form fields when creating.
     *
     * @return array<string, mixed>
     */
    protected function extraDefaults(): array
    {
        return [];
    }

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('q', ''));
        $status = $request->query('status');

        $class = $this->model();

        $rows = $class::query()
            ->when($search !== '', function (Builder $query) use ($search): void {
                $query->where(function (Builder $query) use ($search): void {
                    $query->where('title', 'like', "%{$search}%")
                        ->orWhere('slug', 'like', "%{$search}%");
                });
            })
            ->when($status === 'published', fn (Builder $query) => $query->where('is_published', true))
            ->when($status === 'draft', fn (Builder $query) => $query->where('is_published', false))
            ->latest('updated_at')
            ->paginate(15)
            ->withQueryString()
            ->through(fn (Model $model): array => $this->toRow($model));

        return Inertia::render("admin/{$this->viewDir()}/index", [
            'rows' => $rows,
            'label' => $this->label(),
            'hasCover' => $this->hasCover(),
            'filters' => ['q' => $search, 'status' => $status],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render("admin/{$this->viewDir()}/create", [
            'label' => $this->label(),
            'hasCover' => $this->hasCover(),
            'defaults' => $this->extraDefaults(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validateData($request);

        /** @var TModel $model */
        $model = $this->model()::create($this->attributes($data, null));

        $this->syncCover($request, $model, null);

        SyncContentVectorJob::dispatch($model->getMorphClass(), $model->getKey());

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$this->label()} disimpan dan sedang diindeks."]);

        return to_route("{$this->routeName()}.index");
    }

    public function edit(int $record): Response
    {
        $record = $this->resolveRecord($record);

        return Inertia::render("admin/{$this->viewDir()}/edit", [
            'record' => [
                ...$this->toRow($record),
                'body' => $record->getAttribute('body'),
                'cover_url' => $this->hasCover() ? $record->getAttribute('cover_url') : null,
                'remove_cover' => false,
            ],
            'label' => $this->label(),
            'hasCover' => $this->hasCover(),
        ]);
    }

    public function update(Request $request, int $record): RedirectResponse
    {
        $record = $this->resolveRecord($record);

        $data = $this->validateData($request);
        $oldCover = $this->hasCover() ? $record->getAttribute('cover_path') : null;

        $record->update($this->attributes($data, $record));

        $this->syncCover($request, $record, $oldCover, $data);

        SyncContentVectorJob::dispatch($record->getMorphClass(), $record->getKey());

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$this->label()} diperbarui dan sedang diindeks ulang."]);

        return to_route("{$this->routeName()}.index");
    }

    public function destroy(int $record): RedirectResponse
    {
        $record = $this->resolveRecord($record);

        if ($this->hasCover()) {
            $this->covers->delete($record->getAttribute('cover_path'));
        }

        $type = $record->getMorphClass();
        $id = $record->getKey();
        $record->delete();

        DeleteContentVectorJob::dispatch($type, $id);

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$this->label()} dihapus."]);

        return to_route("{$this->routeName()}.index");
    }

    /**
     * Load the resource by its route id using this resource's model.
     *
     * @return TModel
     */
    private function resolveRecord(int $id): Model
    {
        $class = $this->model();

        /** @var TModel $record */
        $record = $class::query()->findOrFail($id);

        return $record;
    }

    /**
     * @return array<string, mixed>
     */
    private function validateData(Request $request): array
    {
        $rules = [
            'title' => ['required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/'],
            'excerpt' => ['nullable', 'string', 'max:500'],
            'body' => ['required', 'string', function (string $attribute, mixed $value, \Closure $fail) {
                if (mb_strlen(trim(strip_tags((string) $value))) < $this->minBodyLength()) {
                    $fail("Isi konten minimal {$this->minBodyLength()} karakter.");
                }
            }],
            'is_published' => ['required', 'boolean'],
            ...$this->extraRules(),
        ];

        if ($this->hasCover()) {
            $rules['cover'] = ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096', 'dimensions:min_width=400,min_height=300'];
            $rules['cover_alt'] = ['nullable', 'string', 'max:255'];
            $rules['remove_cover'] = ['nullable', 'boolean'];
        }

        $request->merge([
            'is_published' => $request->boolean('is_published'),
            'remove_cover' => $request->boolean('remove_cover'),
        ]);

        return $request->validate($rules);
    }

    /**
     * @param  array<string, mixed>  $data
     * @param  TModel|null  $existing
     * @return array<string, mixed>
     */
    private function attributes(array $data, ?Model $existing): array
    {
        $isPublished = (bool) $data['is_published'];
        $wasPublished = $existing !== null && $existing->getAttribute('published_at') !== null;

        $attributes = [
            'title' => $data['title'],
            'slug' => $this->uniqueSlug($data['slug'] ?? null, $data['title'], $existing),
            'excerpt' => $data['excerpt'] ?? null,
            'body' => $data['body'],
            'is_published' => $isPublished,
            'published_at' => $isPublished ? ($wasPublished ? $existing->getAttribute('published_at') : now()) : null,
            'indexing_status' => 'pending',
            ...$this->extraAttributes($data),
        ];

        if ($this->hasCover()) {
            $attributes['cover_alt'] = $data['cover_alt'] ?? null;
        }

        return $attributes;
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function syncCover(Request $request, Model $record, ?string $oldCover, array $data = []): void
    {
        if (! $this->hasCover()) {
            return;
        }

        if ($request->hasFile('cover')) {
            $this->covers->delete($oldCover);
            $record->update(['cover_path' => $this->covers->store($request->file('cover'))]);
        } elseif ($data['remove_cover'] ?? false) {
            $this->covers->delete($oldCover);
            $record->update(['cover_path' => null]);
        }
    }

    private function uniqueSlug(?string $slug, string $title, ?Model $ignore = null): string
    {
        $base = Str::slug($slug ?: $title) ?: Str::random(8);
        $candidate = $base;
        $suffix = 2;

        $class = $this->model();

        while ($class::query()
            ->where('slug', $candidate)
            ->when($ignore, fn (Builder $query) => $query->whereKeyNot($ignore->getKey()))
            ->exists()
        ) {
            $candidate = $base.'-'.$suffix++;
        }

        return $candidate;
    }

    /**
     * @param  TModel  $model
     * @return array<string, mixed>
     */
    private function toRow(Model $model): array
    {
        return [
            'id' => $model->getKey(),
            'title' => $model->getAttribute('title'),
            'slug' => $model->getAttribute('slug'),
            'excerpt' => $model->getAttribute('excerpt'),
            'is_published' => $model->getAttribute('is_published'),
            'published_at' => $model->getAttribute('published_at')?->toIso8601String(),
            'indexing_status' => $model->getAttribute('indexing_status')?->value,
            'last_indexed_at' => $model->getAttribute('last_indexed_at')?->toIso8601String(),
            'updated_at' => $model->getAttribute('updated_at')?->toIso8601String(),
            ...$this->extraRow($model),
        ];
    }
}

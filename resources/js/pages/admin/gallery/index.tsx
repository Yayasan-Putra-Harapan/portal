import { Head, Link, router } from '@inertiajs/react';
import { ImageOff, Pencil, Play, Plus, Search, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { create, destroy, edit, index } from '@/routes/admin/gallery';
import type { GalleryPaginator, GalleryRow } from '@/types/gallery';

type Filters = { q: string | null; type: string | null };

export default function AdminGalleryIndex({
    items,
    filters,
}: {
    items: GalleryPaginator;
    filters: Filters;
}) {
    const [search, setSearch] = useState(filters.q ?? '');

    useEffect(() => {
        setSearch(filters.q ?? '');
    }, [filters.q]);

    const applyFilters = (patch: Partial<Filters>) => {
        const next = { ...filters, ...patch };

        router.get(
            index.url({
                query: Object.fromEntries(
                    Object.entries(next).filter(
                        ([, value]) => value !== null && value !== '',
                    ),
                ),
            }),
            {},
            { preserveState: true, replace: true },
        );
    };

    const remove = (item: GalleryRow) => {
        if (window.confirm(`Hapus "${item.title}" dari galeri?`)) {
            router.delete(destroy.url(item.id), { preserveScroll: true });
        }
    };

    return (
        <>
            <Head title="Kelola Galeri" />
            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div className="space-y-1">
                        <h1 className="font-display text-2xl tracking-tight text-heading">
                            Kelola Galeri
                        </h1>
                        <p className="text-sm text-subtle">
                            {items.total} item · foto dan video untuk beranda.
                        </p>
                    </div>
                    <Button asChild>
                        <Link href={create()} prefetch>
                            <Plus className="size-4" />
                            Tambah Item
                        </Link>
                    </Button>
                </div>

                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-hairline bg-surface p-3">
                    <form
                        className="relative flex-1 md:max-w-xs"
                        onSubmit={(event) => {
                            event.preventDefault();
                            applyFilters({ q: search });
                        }}
                    >
                        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
                        <input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Cari judul…"
                            className="h-9 w-full rounded-md border border-hairline bg-surface-muted pr-3 pl-9 text-sm text-heading outline-none focus:border-primary/60"
                        />
                    </form>

                    <select
                        value={filters.type ?? ''}
                        onChange={(event) =>
                            applyFilters({ type: event.target.value || null })
                        }
                        className="h-9 rounded-md border border-hairline bg-surface-muted px-3 text-sm text-heading outline-none focus:border-primary/60"
                    >
                        <option value="">Semua jenis</option>
                        <option value="image">Foto</option>
                        <option value="video">Video</option>
                    </select>
                </div>

                {items.data.length === 0 ? (
                    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-hairline bg-surface px-6 py-16 text-center">
                        <span className="flex size-12 items-center justify-center rounded-full bg-surface-muted text-primary">
                            <ImageOff className="size-6" />
                        </span>
                        <p className="text-base font-medium text-heading">
                            Belum ada item galeri.
                        </p>
                        <Button asChild className="mt-2">
                            <Link href={create()}>
                                <Plus className="size-4" />
                                Tambah Item
                            </Link>
                        </Button>
                    </div>
                ) : (
                    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                        {items.data.map((item) => (
                            <li
                                key={item.id}
                                className="group overflow-hidden rounded-xl border border-hairline bg-surface"
                            >
                                <div className="relative aspect-[4/3] bg-surface-muted">
                                    {item.thumbnail ? (
                                        <img
                                            src={item.thumbnail}
                                            alt={item.title}
                                            className="size-full object-cover"
                                        />
                                    ) : (
                                        <div className="grid size-full place-items-center text-subtle">
                                            <ImageOff className="size-6" />
                                        </div>
                                    )}
                                    {item.type === 'video' && (
                                        <span className="absolute inset-0 grid place-items-center">
                                            <span className="grid size-10 place-items-center rounded-full bg-black/60 text-white">
                                                <Play className="size-4 translate-x-0.5 fill-current" />
                                            </span>
                                        </span>
                                    )}
                                    <div className="absolute top-2 left-2 flex gap-1">
                                        <Badge
                                            variant="outline"
                                            className="border-hairline bg-surface/90 text-body/70"
                                        >
                                            {item.type === 'video'
                                                ? 'Video'
                                                : 'Foto'}
                                        </Badge>
                                        {!item.is_published && (
                                            <Badge
                                                variant="outline"
                                                className="border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                                            >
                                                Draf
                                            </Badge>
                                        )}
                                    </div>
                                </div>
                                <div className="space-y-2 p-3">
                                    <p className="truncate text-sm font-medium text-heading">
                                        {item.title}
                                    </p>
                                    <p className="text-xs text-heading/50">
                                        Urutan {item.sort_order}
                                    </p>
                                    <div className="flex gap-2">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            asChild
                                            className="flex-1"
                                        >
                                            <Link href={edit(item.id)} prefetch>
                                                <Pencil className="size-3.5" />
                                                Edit
                                            </Link>
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => remove(item)}
                                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                        >
                                            <Trash2 className="size-3.5" />
                                            <span className="sr-only">
                                                Hapus
                                            </span>
                                        </Button>
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}

                <div className="flex items-center justify-between text-sm text-subtle">
                    <span>
                        {items.from ?? 0}–{items.to ?? 0} dari {items.total}
                    </span>
                    <div className="flex gap-2">
                        {items.prev_page_url && (
                            <Button variant="outline" size="sm" asChild>
                                <Link href={items.prev_page_url}>
                                    Sebelumnya
                                </Link>
                            </Button>
                        )}
                        {items.next_page_url && (
                            <Button variant="outline" size="sm" asChild>
                                <Link href={items.next_page_url}>
                                    Berikutnya
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

AdminGalleryIndex.layout = {
    breadcrumbs: [{ title: 'Galeri', href: index() }],
};

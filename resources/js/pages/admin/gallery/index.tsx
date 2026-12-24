import { Head, Link, router } from '@inertiajs/react';
import { ImageOff, Pencil, Play, Plus, Trash2 } from 'lucide-react';
import {
    AdminPage,
    EmptyState,
    PageHeader,
    Pager,
    SearchField,
    SelectField,
    StatusDot,
} from '@/components/admin/kit';
import { Button } from '@/components/ui/button';
import { panelClass } from '@/lib/admin-ui';
import { cn } from '@/lib/utils';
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

    const hasFilters = Boolean(filters.q || filters.type);
    const createButton = (
        <Button asChild size="sm">
            <Link href={create()} prefetch>
                <Plus />
                Tambah item
            </Link>
        </Button>
    );

    return (
        <>
            <Head title="Kelola Galeri" />
            <AdminPage>
                <PageHeader
                    title="Galeri"
                    meta={`${items.total} foto dan video`}
                >
                    {createButton}
                </PageHeader>

                <div className="flex flex-wrap items-center gap-2">
                    <SearchField
                        value={filters.q}
                        placeholder="Cari judul"
                        onSearch={(q) => applyFilters({ q })}
                    />
                    <SelectField
                        aria-label="Saring jenis"
                        value={filters.type ?? ''}
                        onChange={(event) =>
                            applyFilters({ type: event.target.value || null })
                        }
                        className="h-8 w-auto"
                    >
                        <option value="">Semua jenis</option>
                        <option value="image">Foto</option>
                        <option value="video">Video</option>
                    </SelectField>
                </div>

                {items.data.length === 0 ? (
                    <EmptyState action={hasFilters ? null : createButton}>
                        {hasFilters
                            ? 'Tidak ada yang cocok dengan pencarian ini.'
                            : 'Belum ada item galeri.'}
                    </EmptyState>
                ) : (
                    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                        {items.data.map((item) => (
                            <li
                                key={item.id}
                                className={cn(panelClass, 'overflow-hidden')}
                            >
                                <Link
                                    href={edit(item.id)}
                                    aria-label={`Edit ${item.title}`}
                                    className="relative block aspect-[4/3] bg-muted"
                                >
                                    {item.thumbnail ? (
                                        <img
                                            src={item.thumbnail}
                                            alt=""
                                            loading="lazy"
                                            className="size-full object-cover"
                                        />
                                    ) : (
                                        <span className="grid size-full place-items-center text-muted-foreground">
                                            <ImageOff className="size-5" />
                                        </span>
                                    )}
                                    {item.type === 'video' && (
                                        <span className="absolute inset-0 grid place-items-center">
                                            <span className="grid size-9 place-items-center rounded-full bg-black/60 text-white">
                                                <Play className="size-4 translate-x-px fill-current" />
                                            </span>
                                        </span>
                                    )}
                                </Link>
                                <div className="py-2 pr-1.5 pl-3">
                                    <p
                                        className="truncate text-sm font-medium"
                                        title={item.title}
                                    >
                                        {item.title}
                                    </p>
                                    <div className="flex items-center justify-between">
                                        <StatusDot
                                            tone={
                                                item.is_published
                                                    ? 'ok'
                                                    : 'neutral'
                                            }
                                        >
                                            {item.is_published
                                                ? 'Terbit'
                                                : 'Draf'}
                                        </StatusDot>
                                        <span className="flex">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="size-8"
                                                asChild
                                            >
                                                <Link
                                                    href={edit(item.id)}
                                                    aria-label={`Edit ${item.title}`}
                                                    title="Edit"
                                                    prefetch
                                                >
                                                    <Pencil />
                                                </Link>
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="size-8 text-muted-foreground hover:text-destructive"
                                                aria-label={`Hapus ${item.title}`}
                                                title="Hapus"
                                                onClick={() => remove(item)}
                                            >
                                                <Trash2 />
                                            </Button>
                                        </span>
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}

                <Pager page={items} />
            </AdminPage>
        </>
    );
}

AdminGalleryIndex.layout = {
    breadcrumbs: [{ title: 'Galeri', href: index() }],
};

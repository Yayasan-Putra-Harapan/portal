import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    ExternalLink,
    FileText,
    ImageOff,
    Pencil,
    Pin,
    Plus,
    Search,
    Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
    ContentForm,
    type ContentFormValues,
    type FieldDescriptor,
} from '@/components/admin/content-form';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export type Row = {
    id: number;
    title: string;
    slug: string;
    excerpt: string | null;
    is_published: boolean;
    published_at: string | null;
    indexing_status: string | null;
    updated_at: string | null;
    [key: string]: unknown;
};

export type Paginator = {
    data: Row[];
    total: number;
    from: number | null;
    to: number | null;
    prev_page_url: string | null;
    next_page_url: string | null;
};

type RouteKit = {
    indexUrl: (
        query?: Record<string, string | number | boolean | null | undefined>,
    ) => string;
    createUrl: string;
    editUrl: (id: number) => string;
    destroyUrl: (id: number) => string;
    updateUrl: (id: number) => string;
    storeUrl: string;
    publicUrl?: (row: Row) => string | null;
};

const indexingStyles: Record<string, string> = {
    pending:
        'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400',
    processing:
        'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400',
    indexed:
        'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
    failed: 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400',
};

const indexingLabels: Record<string, string> = {
    pending: 'Menunggu indeks',
    processing: 'Sedang indeks',
    indexed: 'Terindeks',
    failed: 'Gagal indeks',
};

function formatDate(value: string | null): string {
    if (!value) {
        return '—';
    }

    return new Date(value).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

export function ContentIndexPage({
    rows,
    label,
    hasCover,
    filters,
    routes,
    subtitleColumn,
}: {
    rows: Paginator;
    label: string;
    hasCover: boolean;
    filters: { q: string | null; status: string | null };
    routes: RouteKit;
    subtitleColumn?: (row: Row) => string | null;
}) {
    const [search, setSearch] = useState(filters.q ?? '');

    useEffect(() => {
        setSearch(filters.q ?? '');
    }, [filters.q]);

    const applyFilters = (
        patch: Partial<{ q: string; status: string | null }>,
    ) => {
        const next = { ...filters, ...patch };

        router.get(
            routes.indexUrl(
                Object.fromEntries(
                    Object.entries(next).filter(
                        ([, value]) => value !== null && value !== '',
                    ),
                ),
            ),
            {},
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const remove = (row: Row) => {
        if (
            window.confirm(
                `Hapus ${label.toLowerCase()} "${row.title}"? Tindakan ini tidak bisa dibatalkan.`,
            )
        ) {
            router.delete(routes.destroyUrl(row.id), { preserveScroll: true });
        }
    };

    const hasFilters = Boolean(filters.q || filters.status);

    return (
        <>
            <Head title={`Kelola ${label}`} />

            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div className="space-y-1">
                        <h1 className="font-display text-3xl tracking-tight text-heading">
                            Kelola {label}
                        </h1>
                        <p className="text-sm text-subtle">
                            {rows.total} entri ·{' '}
                            {rows.data.filter((row) => row.is_published).length}{' '}
                            terbit di halaman ini
                        </p>
                    </div>

                    <Button asChild>
                        <Link href={routes.createUrl} prefetch>
                            <Plus className="size-4" />
                            Tambah {label}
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
                            placeholder="Cari judul atau slug…"
                            className="h-9 w-full rounded-md border border-hairline bg-surface-muted pr-3 pl-9 text-sm text-heading transition-colors outline-none focus:border-primary focus:ring-[3px] focus:ring-ring/30"
                        />
                    </form>

                    <select
                        value={filters.status ?? ''}
                        onChange={(event) =>
                            applyFilters({ status: event.target.value || null })
                        }
                        className="h-9 rounded-md border border-hairline bg-surface-muted px-3 text-sm text-heading transition-colors outline-none focus:border-primary focus:ring-[3px] focus:ring-ring/30"
                    >
                        <option value="">Semua status</option>
                        <option value="published">Terbit</option>
                        <option value="draft">Draf</option>
                    </select>

                    {hasFilters && (
                        <button
                            type="button"
                            onClick={() => {
                                setSearch('');
                                router.get(
                                    routes.indexUrl(),
                                    {},
                                    { preserveState: true, replace: true },
                                );
                            }}
                            className="text-sm text-primary underline underline-offset-4"
                        >
                            Bersihkan filter
                        </button>
                    )}
                </div>

                {rows.data.length === 0 ? (
                    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-hairline bg-surface px-6 py-16 text-center">
                        <span className="flex size-12 items-center justify-center rounded-full bg-surface-muted text-primary">
                            <FileText className="size-6" />
                        </span>
                        <p className="text-base font-medium text-heading">
                            {hasFilters
                                ? 'Tidak ada yang cocok.'
                                : `Belum ada ${label.toLowerCase()}.`}
                        </p>
                        {!hasFilters && (
                            <Button asChild className="mt-2">
                                <Link href={routes.createUrl}>
                                    <Plus className="size-4" />
                                    Tambah {label}
                                </Link>
                            </Button>
                        )}
                    </div>
                ) : (
                    <div className="overflow-hidden rounded-xl border border-hairline">
                        <ul className="divide-y divide-hairline bg-surface">
                            {rows.data.map((row) => (
                                <li
                                    key={row.id}
                                    className="flex flex-col gap-4 p-4 transition-colors hover:bg-surface-muted md:flex-row md:items-center"
                                >
                                    {hasCover && (
                                        <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface-muted ring-1 ring-hairline">
                                            {row.cover_url ? (
                                                <img
                                                    src={
                                                        row.cover_url as string
                                                    }
                                                    alt=""
                                                    className="size-full object-cover"
                                                />
                                            ) : (
                                                <ImageOff className="size-5 text-subtle" />
                                            )}
                                        </div>
                                    )}

                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            {!row.is_published && (
                                                <Badge
                                                    variant="outline"
                                                    className="border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                                                >
                                                    Draf
                                                </Badge>
                                            )}
                                            {Boolean(row.is_pinned) && (
                                                <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                                                    <Pin className="size-3" />
                                                    Disematkan
                                                </span>
                                            )}
                                        </div>
                                        <Link
                                            href={routes.editUrl(row.id)}
                                            className="mt-1.5 block truncate font-medium text-heading hover:text-primary"
                                        >
                                            {row.title}
                                        </Link>
                                        <p className="truncate text-sm text-subtle">
                                            /{row.slug}
                                            {subtitleColumn?.(row)
                                                ? ` · ${subtitleColumn(row)}`
                                                : ''}
                                        </p>
                                    </div>

                                    <div className="flex shrink-0 items-center gap-2 md:flex-col md:items-end">
                                        {row.indexing_status && (
                                            <span
                                                className={
                                                    'rounded-full border px-2 py-0.5 text-xs font-medium ' +
                                                    (indexingStyles[
                                                        row.indexing_status
                                                    ] ?? 'border-hairline')
                                                }
                                            >
                                                {indexingLabels[
                                                    row.indexing_status
                                                ] ?? row.indexing_status}
                                            </span>
                                        )}
                                        <span className="text-xs text-subtle">
                                            {formatDate(row.updated_at)}
                                        </span>
                                    </div>

                                    <div className="flex shrink-0 gap-2">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            asChild
                                        >
                                            <Link
                                                href={routes.editUrl(row.id)}
                                                prefetch
                                            >
                                                <Pencil className="size-3.5" />
                                                Edit
                                            </Link>
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => remove(row)}
                                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                        >
                                            <Trash2 className="size-3.5" />
                                            <span className="sr-only">
                                                Hapus
                                            </span>
                                        </Button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                <div className="flex items-center justify-between text-sm text-subtle">
                    <span>
                        {rows.from ?? 0}–{rows.to ?? 0} dari {rows.total}
                    </span>

                    <div className="flex gap-2">
                        {rows.prev_page_url && (
                            <Button variant="outline" size="sm" asChild>
                                <Link href={rows.prev_page_url}>
                                    Sebelumnya
                                </Link>
                            </Button>
                        )}
                        {rows.next_page_url && (
                            <Button variant="outline" size="sm" asChild>
                                <Link href={rows.next_page_url}>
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

export function ContentCreatePage({
    label,
    hasCover,
    extras,
    routes,
    defaults,
    titleLabel,
    bodyLabel,
}: {
    label: string;
    hasCover: boolean;
    extras: FieldDescriptor[];
    routes: RouteKit;
    defaults?: ContentFormValues;
    titleLabel?: string;
    bodyLabel?: string;
}) {
    return (
        <>
            <Head title={`Tambah ${label}`} />
            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
                <div className="space-y-2">
                    <a
                        href={routes.indexUrl()}
                        className="inline-flex items-center gap-1.5 text-sm text-subtle transition-colors hover:text-heading"
                    >
                        <ArrowLeft className="size-4" />
                        Kembali
                    </a>
                    <h1 className="font-display text-3xl tracking-tight text-heading">
                        Tambah {label}
                    </h1>
                </div>

                <ContentForm
                    action={routes.storeUrl}
                    method="post"
                    label={label}
                    hasCover={hasCover}
                    cancelHref={routes.indexUrl()}
                    extras={extras}
                    defaults={defaults}
                    titleLabel={titleLabel}
                    bodyLabel={bodyLabel}
                    submitLabel="Simpan"
                />
            </div>
        </>
    );
}

export function ContentEditPage({
    label,
    hasCover,
    extras,
    record,
    routes,
    titleLabel,
    bodyLabel,
}: {
    label: string;
    hasCover: boolean;
    extras: FieldDescriptor[];
    record: Row & { body?: string; cover_url?: string | null };
    routes: RouteKit;
    titleLabel?: string;
    bodyLabel?: string;
}) {
    const publicUrl = routes.publicUrl?.(record);

    const remove = () => {
        if (
            window.confirm(
                `Hapus ${label.toLowerCase()} "${record.title}"? Tindakan ini tidak bisa dibatalkan.`,
            )
        ) {
            router.delete(routes.destroyUrl(record.id));
        }
    };

    return (
        <>
            <Head title={`Edit ${label}`} />
            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-2">
                        <a
                            href={routes.indexUrl()}
                            className="inline-flex items-center gap-1.5 text-sm text-subtle transition-colors hover:text-heading"
                        >
                            <ArrowLeft className="size-4" />
                            Kembali
                        </a>
                        <h1 className="font-display text-3xl tracking-tight text-heading">
                            Edit {label}
                        </h1>
                    </div>

                    <div className="flex gap-2">
                        {publicUrl && record.is_published && (
                            <Button asChild variant="outline" size="sm">
                                <a
                                    href={publicUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    <ExternalLink className="size-3.5" />
                                    Lihat di portal
                                </a>
                            </Button>
                        )}
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={remove}
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        >
                            <Trash2 className="size-3.5" />
                            Hapus
                        </Button>
                    </div>
                </div>

                <ContentForm
                    action={routes.updateUrl(record.id)}
                    method="put"
                    label={label}
                    hasCover={hasCover}
                    cancelHref={routes.indexUrl()}
                    extras={extras}
                    defaults={record}
                    titleLabel={titleLabel}
                    bodyLabel={bodyLabel}
                    submitLabel="Perbarui"
                />
            </div>
        </>
    );
}

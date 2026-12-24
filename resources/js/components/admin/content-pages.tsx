import { Head, Link, router } from '@inertiajs/react';
import {
    ExternalLink,
    ImageOff,
    Pencil,
    Pin,
    Plus,
    Trash2,
} from 'lucide-react';
import {
    ContentForm,
    type ContentFormValues,
    type FieldDescriptor,
} from '@/components/admin/content-form';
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
import {
    formatDate,
    indexingStatus,
    panelClass,
    tableClass,
    tbodyClass,
    theadClass,
} from '@/lib/admin-ui';
import { cn } from '@/lib/utils';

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

function confirmDelete(label: string, title: string): boolean {
    return window.confirm(
        `Hapus ${label} "${title}"? Tindakan ini tidak bisa dibatalkan.`,
    );
}

/** FAQ keeps its capitals; other labels read as ordinary words. */
function inSentence(label: string): string {
    return label === label.toUpperCase() ? label : label.toLowerCase();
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
    const applyFilters = (patch: Partial<typeof filters>) => {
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
        if (confirmDelete(inSentence(label), row.title)) {
            router.delete(routes.destroyUrl(row.id), { preserveScroll: true });
        }
    };

    const hasFilters = Boolean(filters.q || filters.status);
    const createButton = (
        <Button asChild size="sm">
            <Link href={routes.createUrl} prefetch>
                <Plus />
                Tambah {inSentence(label)}
            </Link>
        </Button>
    );

    return (
        <>
            <Head title={`Kelola ${label}`} />

            <AdminPage>
                <PageHeader title={label} meta={`${rows.total} entri`}>
                    {createButton}
                </PageHeader>

                <div className="flex flex-wrap items-center gap-2">
                    <SearchField
                        value={filters.q}
                        placeholder="Cari judul atau slug"
                        onSearch={(q) => applyFilters({ q })}
                    />
                    <SelectField
                        aria-label="Saring status"
                        value={filters.status ?? ''}
                        onChange={(event) =>
                            applyFilters({ status: event.target.value || null })
                        }
                        className="h-8 w-auto"
                    >
                        <option value="">Semua status</option>
                        <option value="published">Terbit</option>
                        <option value="draft">Draf</option>
                    </SelectField>
                    {hasFilters && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                                applyFilters({ q: null, status: null })
                            }
                        >
                            Hapus filter
                        </Button>
                    )}
                </div>

                {rows.data.length === 0 ? (
                    <EmptyState action={hasFilters ? null : createButton}>
                        {hasFilters
                            ? 'Tidak ada yang cocok dengan pencarian ini.'
                            : `Belum ada ${inSentence(label)}.`}
                    </EmptyState>
                ) : (
                    <div className={cn(panelClass, 'overflow-hidden')}>
                        <table className={cn(tableClass, 'table-fixed')}>
                            <thead className={theadClass}>
                                <tr>
                                    <th>Judul</th>
                                    <th className="w-24">Status</th>
                                    <th className="w-28 max-md:hidden">
                                        Indeks AI
                                    </th>
                                    <th className="w-32 max-md:hidden">
                                        Diperbarui
                                    </th>
                                    <th className="w-24">
                                        <span className="sr-only">Aksi</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody className={tbodyClass}>
                                {rows.data.map((row) => {
                                    const indexing = indexingStatus(
                                        row.indexing_status,
                                    );
                                    const subtitle = subtitleColumn?.(row);

                                    return (
                                        <tr key={row.id}>
                                            <td>
                                                <div className="flex items-center gap-3">
                                                    {hasCover && (
                                                        <Cover
                                                            url={
                                                                row.cover_url as
                                                                    | string
                                                                    | null
                                                            }
                                                        />
                                                    )}
                                                    <div className="min-w-0">
                                                        <Link
                                                            href={routes.editUrl(
                                                                row.id,
                                                            )}
                                                            className="font-medium hover:text-primary max-md:line-clamp-2 md:block md:truncate"
                                                        >
                                                            {Boolean(
                                                                row.is_pinned,
                                                            ) && (
                                                                <Pin
                                                                    aria-label="Disematkan"
                                                                    className="mr-1 inline size-3.5 text-primary"
                                                                />
                                                            )}
                                                            {row.title}
                                                        </Link>
                                                        <p className="truncate text-[13px] text-muted-foreground">
                                                            {subtitle ??
                                                                `/${row.slug}`}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td>
                                                <StatusDot
                                                    tone={
                                                        row.is_published
                                                            ? 'ok'
                                                            : 'neutral'
                                                    }
                                                >
                                                    {row.is_published
                                                        ? 'Terbit'
                                                        : 'Draf'}
                                                </StatusDot>
                                            </td>
                                            <td className="max-md:hidden">
                                                {row.indexing_status ? (
                                                    <StatusDot
                                                        tone={indexing.tone}
                                                    >
                                                        {indexing.label}
                                                    </StatusDot>
                                                ) : (
                                                    '—'
                                                )}
                                            </td>
                                            <td className="text-[13px] text-muted-foreground max-md:hidden">
                                                {formatDate(row.updated_at)}
                                            </td>
                                            <td>
                                                <div className="flex justify-end gap-0.5">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="size-8"
                                                        asChild
                                                    >
                                                        <Link
                                                            href={routes.editUrl(
                                                                row.id,
                                                            )}
                                                            prefetch
                                                            aria-label={`Edit ${row.title}`}
                                                            title="Edit"
                                                        >
                                                            <Pencil />
                                                        </Link>
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="size-8 text-muted-foreground hover:text-destructive"
                                                        aria-label={`Hapus ${row.title}`}
                                                        title="Hapus"
                                                        onClick={() =>
                                                            remove(row)
                                                        }
                                                    >
                                                        <Trash2 />
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

                <Pager page={rows} />
            </AdminPage>
        </>
    );
}

function Cover({ url }: { url: string | null }) {
    return (
        <div className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-md bg-muted">
            {url ? (
                <img src={url} alt="" className="size-full object-cover" />
            ) : (
                <ImageOff className="size-4 text-muted-foreground" />
            )}
        </div>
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
            <AdminPage>
                <PageHeader title={`Tambah ${inSentence(label)}`} />
                <ContentForm
                    action={routes.storeUrl}
                    method="post"
                    hasCover={hasCover}
                    cancelHref={routes.indexUrl()}
                    extras={extras}
                    defaults={defaults}
                    titleLabel={titleLabel}
                    bodyLabel={bodyLabel}
                    submitLabel="Simpan"
                />
            </AdminPage>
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
        if (confirmDelete(inSentence(label), record.title)) {
            router.delete(routes.destroyUrl(record.id));
        }
    };

    return (
        <>
            <Head title={`Edit ${label}`} />
            <AdminPage>
                <PageHeader title={`Edit ${inSentence(label)}`}>
                    {publicUrl && record.is_published && (
                        <Button asChild variant="outline" size="sm">
                            <a
                                href={publicUrl}
                                target="_blank"
                                rel="noreferrer"
                            >
                                Lihat di portal
                                <ExternalLink />
                            </a>
                        </Button>
                    )}
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={remove}
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                        <Trash2 />
                        Hapus
                    </Button>
                </PageHeader>
                <ContentForm
                    action={routes.updateUrl(record.id)}
                    method="put"
                    hasCover={hasCover}
                    cancelHref={routes.indexUrl()}
                    extras={extras}
                    defaults={record}
                    titleLabel={titleLabel}
                    bodyLabel={bodyLabel}
                    submitLabel="Simpan perubahan"
                />
            </AdminPage>
        </>
    );
}

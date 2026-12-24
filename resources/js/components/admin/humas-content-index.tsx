import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowUpRight,
    ExternalLink,
    FileText,
    Info,
    Search,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
    HumasSyncStatusCard,
    type HumasSyncStatusData,
} from '@/components/admin/humas-sync-status';
import { Button } from '@/components/ui/button';

type HumasRow = {
    id: number;
    title: string;
    slug: string;
    unit: string | null;
    excerpt: string | null;
    date: string | null;
    meta: string | null;
    indexing_status: string | null;
};

type HumasPaginator = {
    data: HumasRow[];
    total: number;
    from: number | null;
    to: number | null;
    prev_page_url: string | null;
    next_page_url: string | null;
};

export type HumasContentProps = {
    kind: 'news' | 'announcements' | 'agenda';
    label: string;
    rows: HumasPaginator;
    filters: { q: string | null };
    publicPath: string;
    manageUrl: string;
    syncStatus: HumasSyncStatusData;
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
    indexed: 'Terindeks AI',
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

export default function HumasContentIndex({
    label,
    rows,
    filters,
    publicPath,
    manageUrl,
    syncStatus,
    baseUrl,
}: HumasContentProps & { baseUrl: string }) {
    const [search, setSearch] = useState(filters.q ?? '');

    useEffect(() => {
        setSearch(filters.q ?? '');
    }, [filters.q]);

    const applySearch = () => {
        router.get(baseUrl, search.trim() === '' ? {} : { q: search.trim() }, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    return (
        <>
            <Head title={label} />

            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
                <div className="space-y-1">
                    <p className="text-sm font-medium text-subtle">
                        Konten Humas
                    </p>
                    <h1 className="font-display text-3xl tracking-tight text-heading">
                        {label}
                    </h1>
                    <p className="text-sm text-subtle">
                        {rows.total} entri · hanya baca dari sinkronisasi Humas
                        · status indeks mengikuti antrean RAG
                    </p>
                </div>

                <div className="flex flex-col gap-4 rounded-xl border border-hairline bg-surface p-4 md:flex-row md:items-center md:justify-between">
                    <div className="flex items-start gap-3">
                        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-muted text-primary">
                            <Info className="size-4" />
                        </span>
                        <div>
                            <p className="text-sm font-medium text-heading">
                                Dikelola di panel Humas
                            </p>
                            <p className="mt-0.5 max-w-xl text-xs leading-relaxed text-subtle">
                                Halaman ini hanya menampilkan salinan yang
                                tersinkron. Tambah, ubah, atau hapus{' '}
                                {label.toLowerCase()} melalui panel Humas.
                            </p>
                        </div>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                        <Button asChild variant="outline" size="sm">
                            <a
                                href={publicPath}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                Lihat di portal
                                <ArrowUpRight className="size-3.5" />
                            </a>
                        </Button>
                        {manageUrl !== '' && (
                            <Button asChild size="sm">
                                <a
                                    href={manageUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    Kelola di Humas
                                    <ExternalLink className="size-3.5" />
                                </a>
                            </Button>
                        )}
                    </div>
                </div>

                <HumasSyncStatusCard status={syncStatus} />

                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-hairline bg-surface p-3">
                    <form
                        className="relative flex-1 md:max-w-xs"
                        onSubmit={(event) => {
                            event.preventDefault();
                            applySearch();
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
                    {filters.q && (
                        <button
                            type="button"
                            onClick={() => {
                                setSearch('');
                                router.get(
                                    baseUrl,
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
                            {filters.q
                                ? 'Tidak ada yang cocok.'
                                : `Belum ada ${label.toLowerCase()} dari Humas.`}
                        </p>
                    </div>
                ) : (
                    <ul className="divide-y divide-hairline overflow-hidden rounded-xl border border-hairline bg-surface">
                        {rows.data.map((row) => (
                            <li
                                key={row.id}
                                className="flex flex-col gap-4 p-4 transition-colors hover:bg-surface-muted/50 md:flex-row md:items-start"
                            >
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        {row.unit && (
                                            <span className="rounded-full border border-hairline bg-surface-muted px-2 py-0.5 text-xs font-medium text-subtle">
                                                {row.unit}
                                            </span>
                                        )}
                                        {row.indexing_status && (
                                            <span
                                                title="Status indeks konten untuk chatbot RAG"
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
                                    </div>
                                    <p className="mt-2 font-medium text-heading">
                                        {row.title}
                                    </p>
                                    {row.excerpt && (
                                        <p className="mt-1 line-clamp-2 text-sm text-subtle">
                                            {row.excerpt}
                                        </p>
                                    )}
                                    <p className="mt-2 truncate text-xs text-subtle">
                                        {formatDate(row.date)}
                                        {row.meta ? ` · ${row.meta}` : ''}
                                        {row.slug ? ` · /${row.slug}` : ''}
                                    </p>
                                </div>

                                <div className="flex shrink-0 items-center gap-2 md:flex-col md:items-end">
                                    <Button asChild variant="outline" size="sm">
                                        <a
                                            href={
                                                row.slug
                                                    ? publicPath === '/agenda'
                                                        ? publicPath
                                                        : `${publicPath}/${row.slug}`
                                                    : publicPath
                                            }
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            Lihat di portal
                                            <ArrowUpRight className="size-3.5" />
                                        </a>
                                    </Button>
                                </div>
                            </li>
                        ))}
                    </ul>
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

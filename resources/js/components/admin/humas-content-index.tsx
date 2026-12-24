import { Head, router } from '@inertiajs/react';
import { ArrowUpRight, ExternalLink } from 'lucide-react';
import {
    HumasSyncLine,
    type HumasSyncStatusData,
} from '@/components/admin/humas-sync-status';
import {
    AdminPage,
    EmptyState,
    PageHeader,
    Pager,
    SearchField,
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

export default function HumasContentIndex({
    label,
    rows,
    filters,
    publicPath,
    manageUrl,
    syncStatus,
    baseUrl,
}: HumasContentProps & { baseUrl: string }) {
    const search = (term: string) => {
        router.get(baseUrl, term === '' ? {} : { q: term }, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const publicUrl = (row: HumasRow) =>
        row.slug && publicPath !== '/agenda'
            ? `${publicPath}/${row.slug}`
            : publicPath;

    return (
        <>
            <Head title={label} />

            <AdminPage>
                <PageHeader
                    title={label}
                    meta={`${rows.total} entri dari Humas. Tambah, ubah, atau hapus lewat panel Humas.`}
                >
                    <Button asChild variant="outline" size="sm">
                        <a
                            href={publicPath}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            Lihat halaman
                            <ArrowUpRight />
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
                                <ExternalLink />
                            </a>
                        </Button>
                    )}
                </PageHeader>

                <HumasSyncLine status={syncStatus} />

                <div className="flex flex-wrap items-center gap-2">
                    <SearchField
                        value={filters.q}
                        placeholder="Cari judul atau slug"
                        onSearch={search}
                    />
                    {filters.q && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => search('')}
                        >
                            Hapus filter
                        </Button>
                    )}
                </div>

                {rows.data.length === 0 ? (
                    <EmptyState>
                        {filters.q
                            ? 'Tidak ada yang cocok dengan pencarian ini.'
                            : `Belum ada ${label.toLowerCase()} dari Humas.`}
                    </EmptyState>
                ) : (
                    <div className={cn(panelClass, 'overflow-hidden')}>
                        <table className={cn(tableClass, 'table-fixed')}>
                            <thead className={theadClass}>
                                <tr>
                                    <th>Judul</th>
                                    <th className="w-36 max-lg:hidden">Unit</th>
                                    <th className="w-32 max-md:hidden">
                                        Tanggal
                                    </th>
                                    <th className="w-28 max-sm:hidden">
                                        Indeks AI
                                    </th>
                                    <th className="w-16">
                                        <span className="sr-only">Aksi</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody className={tbodyClass}>
                                {rows.data.map((row) => {
                                    const indexing = indexingStatus(
                                        row.indexing_status,
                                    );

                                    return (
                                        <tr key={row.id}>
                                            <td>
                                                <p
                                                    className="font-medium max-md:line-clamp-2 md:truncate"
                                                    title={row.title}
                                                >
                                                    {row.title}
                                                </p>
                                                <p className="truncate text-[13px] text-muted-foreground">
                                                    <span className="md:hidden">
                                                        {formatDate(row.date)}
                                                        {' · '}
                                                    </span>
                                                    {row.meta
                                                        ? `${row.meta} · `
                                                        : ''}
                                                    {row.excerpt ??
                                                        `/${row.slug}`}
                                                </p>
                                            </td>
                                            <td className="truncate text-[13px] text-muted-foreground max-lg:hidden">
                                                {row.unit ?? '—'}
                                            </td>
                                            <td className="text-[13px] text-muted-foreground max-md:hidden">
                                                {formatDate(row.date)}
                                            </td>
                                            <td className="max-sm:hidden">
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
                                            <td className="text-right">
                                                <Button
                                                    asChild
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8"
                                                >
                                                    <a
                                                        href={publicUrl(row)}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        aria-label={`Lihat ${row.title} di portal`}
                                                        title="Lihat di portal"
                                                    >
                                                        <ArrowUpRight />
                                                    </a>
                                                </Button>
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

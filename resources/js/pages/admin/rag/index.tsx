import { Head, router } from '@inertiajs/react';
import { RefreshCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { useState } from 'react';
import {
    reindex,
    reindexRecord,
} from '@/actions/App/Http/Controllers/Admin/RagController';
import {
    AdminPage,
    PageHeader,
    Panel,
    StatStrip,
    StatusDot,
} from '@/components/admin/kit';
import { Button } from '@/components/ui/button';
import {
    formatDuration,
    formatNumber,
    indexingStatus,
    tableClass,
    tbodyClass,
    theadClass,
    timeAgo,
} from '@/lib/admin-ui';
import { cn } from '@/lib/utils';
import { index as ragIndex } from '@/routes/admin/rag';

type Summary = {
    chunks: number;
    documents: number;
    total: number;
    status: Record<string, number>;
    chat: {
        avg_ms: number | null;
        p95_ms: number | null;
        count: number;
        answered: number;
        refused: number;
        total: number;
    };
    indexing: {
        avg_ms: number | null;
        p95_ms: number | null;
        count: number;
    };
    qdrant: {
        available: boolean;
        status?: string;
        points?: number;
        dimension?: number;
        error?: string;
    };
};

type ContentRow = {
    id: number;
    type: string;
    type_label: string;
    title: string;
    slug: string;
    is_published: boolean;
    indexing_status: string | null;
    last_indexed_at: string | null;
    chunks: number;
};

type Telemetry = {
    id: number;
    operation: string;
    reference_id: string | null;
    chunk_size: number;
    top_k: number | null;
    preprocess_ms: number | null;
    embedding_ms: number | null;
    vector_db_ms: number | null;
    llm_ms: number | null;
    total_ms: number;
    created_at: string | null;
};

type Config = {
    chunk_size: number;
    chunk_overlap: number;
    top_k: number;
    similarity_threshold: number;
    min_score: number;
    min_margin: number;
};

type Props = {
    summary: Summary;
    contents: ContentRow[];
    telemetry: Telemetry[];
    config: Config;
};

const operationLabels: Record<string, string> = {
    chat_query: 'Tanya jawab',
    indexing_create: 'Indeks baru',
    indexing_update: 'Indeks ulang',
    indexing_delete: 'Hapus vektor',
};

export default function RagDashboard({
    summary,
    contents,
    telemetry,
    config,
}: Props) {
    const [busy, setBusy] = useState(false);

    const runReindex = () => {
        if (
            !window.confirm(
                'Indeks ulang seluruh konten ke Qdrant? Proses berjalan di latar belakang.',
            )
        ) {
            return;
        }

        setBusy(true);
        router.post(
            reindex.url(),
            {},
            { preserveScroll: true, onFinish: () => setBusy(false) },
        );
    };

    const reindexOne = (row: ContentRow) => {
        router.post(
            reindexRecord.url({ contentType: row.type, record: row.id }),
            {},
            { preserveScroll: true },
        );
    };

    const successRate =
        summary.chat.total === 0
            ? 0
            : Math.round((summary.chat.answered / summary.chat.total) * 100);

    const facts: [label: string, value: ReactNode][] = [
        [
            'Qdrant',
            <StatusDot
                key="qdrant"
                tone={summary.qdrant.available ? 'ok' : 'danger'}
            >
                {summary.qdrant.available
                    ? `${formatNumber(summary.qdrant.points ?? 0)} titik, ${summary.qdrant.dimension ?? 0} dimensi`
                    : (summary.qdrant.error ?? 'Tidak tersedia')}
            </StatusDot>,
        ],
        ['Waktu indeks', formatDuration(summary.indexing.avg_ms)],
        ['Ukuran chunk', `${config.chunk_size} token`],
        ['Overlap', `${config.chunk_overlap} token`],
        ['Top-K', `${config.top_k} potongan`],
        ['Ambang skor', config.min_score.toFixed(2)],
        ['Margin relevansi', config.min_margin.toFixed(2)],
        ['Ambang potongan', config.similarity_threshold.toFixed(2)],
    ];

    return (
        <>
            <Head title="RAG & Indeks" />

            <AdminPage>
                <PageHeader
                    title="RAG & Indeks"
                    meta="Pengetahuan yang dipakai chatbot untuk menjawab."
                >
                    <Button size="sm" onClick={runReindex} disabled={busy}>
                        <RefreshCw className={cn(busy && 'animate-spin')} />
                        Indeks ulang semua
                    </Button>
                </PageHeader>

                <StatStrip
                    items={[
                        {
                            label: 'Konten terindeks',
                            value: formatNumber(summary.status.indexed ?? 0),
                            hint: `dari ${formatNumber(summary.total)} konten`,
                        },
                        {
                            label: 'Potongan vektor',
                            value: formatNumber(summary.chunks),
                            hint: 'tersimpan di Qdrant',
                        },
                        {
                            label: 'Waktu jawab',
                            value: formatDuration(summary.chat.avg_ms),
                            hint: `p95 ${formatDuration(summary.chat.p95_ms)}`,
                        },
                        {
                            label: 'Terjawab',
                            value: `${successRate}%`,
                            hint: `${summary.chat.answered} dijawab, ${summary.chat.refused} ditolak`,
                        },
                    ]}
                />

                <Panel title="Mesin dan pengaturan" className="px-4 py-3">
                    <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm md:grid-cols-4">
                        {facts.map(([label, value]) => (
                            <div key={label} className="min-w-0">
                                <dt className="text-[13px] text-muted-foreground">
                                    {label}
                                </dt>
                                <dd className="break-words tabular-nums">
                                    {value}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </Panel>

                <Panel
                    title="Status per konten"
                    action={
                        <div className="flex flex-wrap justify-end gap-x-4">
                            {(
                                [
                                    'indexed',
                                    'pending',
                                    'processing',
                                    'failed',
                                ] as const
                            )
                                .filter((key) => summary.status[key])
                                .map((key) => {
                                    const { label, tone } = indexingStatus(key);

                                    return (
                                        <StatusDot key={key} tone={tone}>
                                            {summary.status[key]}{' '}
                                            {label.toLowerCase()}
                                        </StatusDot>
                                    );
                                })}
                        </div>
                    }
                >
                    <table className={cn(tableClass, 'table-fixed')}>
                        <thead className={theadClass}>
                            <tr>
                                <th>Konten</th>
                                <th className="w-32 max-md:hidden">Jenis</th>
                                <th className="w-28">Status</th>
                                <th className="w-24 text-right max-sm:hidden">
                                    Potongan
                                </th>
                                <th className="w-36 max-md:hidden">Diindeks</th>
                                <th className="w-14">
                                    <span className="sr-only">Aksi</span>
                                </th>
                            </tr>
                        </thead>
                        <tbody className={tbodyClass}>
                            {contents.map((row) => {
                                const { label, tone } = indexingStatus(
                                    row.indexing_status,
                                );

                                return (
                                    <tr key={`${row.type}-${row.id}`}>
                                        <td
                                            className="font-medium md:truncate"
                                            title={row.title}
                                        >
                                            {row.title}
                                            {!row.is_published && (
                                                <span className="font-normal text-muted-foreground">
                                                    {' '}
                                                    (draf)
                                                </span>
                                            )}
                                        </td>
                                        <td className="text-[13px] text-muted-foreground max-md:hidden">
                                            {row.type_label}
                                        </td>
                                        <td>
                                            <StatusDot tone={tone}>
                                                {label}
                                            </StatusDot>
                                        </td>
                                        <td className="text-right tabular-nums max-sm:hidden">
                                            {row.chunks}
                                        </td>
                                        <td className="text-[13px] text-muted-foreground max-md:hidden">
                                            {timeAgo(row.last_indexed_at)}
                                        </td>
                                        <td className="py-1! text-right">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="size-8"
                                                aria-label={`Indeks ulang ${row.title}`}
                                                title="Indeks ulang"
                                                onClick={() => reindexOne(row)}
                                            >
                                                <RefreshCw />
                                            </Button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </Panel>

                <Panel title="Telemetri terbaru" className="overflow-x-auto">
                    <table className={cn(tableClass, 'min-w-[40rem]')}>
                        <thead className={theadClass}>
                            <tr>
                                <th>Waktu</th>
                                <th>Operasi</th>
                                <th>Referensi</th>
                                <th className="text-right">Embed</th>
                                <th className="text-right">Vektor</th>
                                <th className="text-right">LLM</th>
                                <th className="text-right">Total</th>
                            </tr>
                        </thead>
                        <tbody className={cn(tbodyClass, 'tabular-nums')}>
                            {telemetry.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="py-6! text-center text-muted-foreground"
                                    >
                                        Belum ada telemetri. Ajukan pertanyaan
                                        ke chatbot.
                                    </td>
                                </tr>
                            ) : (
                                telemetry.map((log) => (
                                    <tr key={log.id}>
                                        <td className="whitespace-nowrap text-muted-foreground">
                                            {timeAgo(log.created_at)}
                                        </td>
                                        <td>
                                            {operationLabels[log.operation] ??
                                                log.operation}
                                        </td>
                                        <td className="max-w-56 truncate text-muted-foreground">
                                            {log.reference_id ?? '—'}
                                        </td>
                                        {[
                                            log.embedding_ms,
                                            log.vector_db_ms,
                                            log.llm_ms,
                                        ].map((duration, column) => (
                                            <td
                                                key={column}
                                                className="text-right"
                                            >
                                                {formatDuration(duration)}
                                            </td>
                                        ))}
                                        <td className="text-right font-medium">
                                            {formatDuration(log.total_ms)}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </Panel>
            </AdminPage>
        </>
    );
}

RagDashboard.layout = {
    breadcrumbs: [{ title: 'RAG & Indeks', href: ragIndex() }],
};

import { Head, router } from '@inertiajs/react';
import {
    Activity,
    CircleDashed,
    Database,
    Gauge,
    RefreshCw,
    ShieldCheck,
    Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import {
    reindex,
    reindexRecord,
} from '@/actions/App/Http/Controllers/Admin/RagController';
import { Button } from '@/components/ui/button';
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

const statusStyles: Record<string, string> = {
    pending:
        'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400',
    processing:
        'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400',
    indexed:
        'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
    failed: 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400',
};

const statusLabels: Record<string, string> = {
    pending: 'Menunggu',
    processing: 'Proses',
    indexed: 'Terindeks',
    failed: 'Gagal',
};

const operationLabels: Record<string, string> = {
    chat_query: 'Tanya jawab',
    indexing_create: 'Indeks baru',
    indexing_update: 'Indeks ulang',
    indexing_delete: 'Hapus vektor',
};

function ms(value: number | null): string {
    return value === null ? '—' : `${Math.round(value)} ms`;
}

function timeAgo(value: string | null): string {
    if (!value) {
        return 'Belum pernah';
    }

    const minutes = Math.round(
        (Date.now() - new Date(value).getTime()) / 60000,
    );

    if (minutes < 1) {
        return 'Baru saja';
    }

    if (minutes < 60) {
        return `${minutes} menit lalu`;
    }

    const hours = Math.round(minutes / 60);

    if (hours < 24) {
        return `${hours} jam lalu`;
    }

    return `${Math.round(hours / 24)} hari lalu`;
}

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

    const statCards = [
        {
            label: 'Potongan vektor',
            value: summary.chunks,
            hint: 'tersimpan di Qdrant',
            icon: Database,
            tone: 'text-sky-500',
        },
        {
            label: 'Konten terindeks',
            value: summary.status.indexed ?? 0,
            hint: `${summary.total} konten total`,
            icon: CircleDashed,
            tone: 'text-emerald-500',
        },
        {
            label: 'Latensi jawaban',
            value: ms(summary.chat.avg_ms),
            hint: `p95 ${ms(summary.chat.p95_ms)}`,
            icon: Gauge,
            tone: 'text-primary',
        },
        {
            label: 'Tingkat terlayani',
            value: `${successRate}%`,
            hint: `${summary.chat.answered} dijawab · ${summary.chat.refused} ditolak`,
            icon: ShieldCheck,
            tone: 'text-amber-500',
        },
    ];

    return (
        <>
            <Head title="RAG & Indeks" />

            <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 md:px-6 md:py-8">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div className="space-y-1">
                        <p className="text-sm font-medium text-muted-foreground">
                            Pipeline Retrieval-Augmented Generation
                        </p>
                        <h1 className="font-display text-3xl tracking-tight text-foreground">
                            Indeks pengetahuan AI
                        </h1>
                    </div>

                    <Button onClick={runReindex} disabled={busy}>
                        <RefreshCw
                            className={`size-4 ${busy ? 'animate-spin' : ''}`}
                        />
                        Indeks ulang semua
                    </Button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {statCards.map((stat) => (
                        <div
                            key={stat.label}
                            className="rounded-xl border border-border bg-card p-5 shadow-xs"
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-medium text-muted-foreground">
                                    {stat.label}
                                </span>
                                <stat.icon className={`size-5 ${stat.tone}`} />
                            </div>
                            <p className="mt-3 font-display text-3xl text-foreground tabular-nums">
                                {stat.value}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                {stat.hint}
                            </p>
                        </div>
                    ))}
                </div>

                <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
                    <section className="rounded-xl border border-border bg-card p-5 shadow-xs">
                        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                            <Activity className="size-4 text-primary" />
                            Kesehatan pipeline
                        </h2>
                        <dl className="mt-4 space-y-3 text-sm">
                            <div className="flex items-center justify-between">
                                <dt className="text-muted-foreground">
                                    Vector database
                                </dt>
                                <dd className="font-medium">
                                    {summary.qdrant.available ? (
                                        <span className="text-emerald-600 dark:text-emerald-400">
                                            {summary.qdrant.status ?? 'aktif'} ·{' '}
                                            {summary.qdrant.points ?? 0} titik ·{' '}
                                            {summary.qdrant.dimension ?? 0}-dim
                                        </span>
                                    ) : (
                                        <span className="text-red-600 dark:text-red-400">
                                            {summary.qdrant.error ??
                                                'tidak tersedia'}
                                        </span>
                                    )}
                                </dd>
                            </div>
                            <div className="flex items-center justify-between">
                                <dt className="text-muted-foreground">
                                    Latensi indeks (rata-rata)
                                </dt>
                                <dd className="font-medium tabular-nums">
                                    {ms(summary.indexing.avg_ms)}
                                </dd>
                            </div>
                            <div className="flex items-center justify-between">
                                <dt className="text-muted-foreground">
                                    Status indeks
                                </dt>
                                <dd className="flex flex-wrap gap-1.5">
                                    {(
                                        [
                                            'indexed',
                                            'pending',
                                            'processing',
                                            'failed',
                                        ] as const
                                    ).map((key) => (
                                        <span
                                            key={key}
                                            className={`rounded-full border px-2 py-0.5 text-xs font-medium ${statusStyles[key]}`}
                                        >
                                            {statusLabels[key]}{' '}
                                            {summary.status[key] ?? 0}
                                        </span>
                                    ))}
                                </dd>
                            </div>
                        </dl>
                    </section>

                    <section className="rounded-xl border border-border bg-card p-5 shadow-xs">
                        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                            <Sparkles className="size-4 text-primary" />
                            Konfigurasi retrieval
                        </h2>
                        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                            {[
                                ['Ukuran chunk', `${config.chunk_size} token`],
                                ['Overlap', `${config.chunk_overlap} token`],
                                ['Top-K', `${config.top_k} potongan`],
                                ['Ambang skor', config.min_score.toFixed(2)],
                                [
                                    'Margin relevansi',
                                    config.min_margin.toFixed(2),
                                ],
                                [
                                    'Ambang potongan',
                                    config.similarity_threshold.toFixed(2),
                                ],
                            ].map(([label, value]) => (
                                <div key={label}>
                                    <dt className="text-xs text-muted-foreground">
                                        {label}
                                    </dt>
                                    <dd className="font-medium tabular-nums">
                                        {value}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    </section>
                </div>

                <section className="space-y-3">
                    <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                        Status indeks per konten
                    </h2>

                    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
                        <table className="w-full text-sm">
                            <thead className="bg-muted/50 text-left text-xs text-muted-foreground uppercase">
                                <tr>
                                    <th className="px-4 py-2.5 font-medium">
                                        Konten
                                    </th>
                                    <th className="hidden px-4 py-2.5 font-medium md:table-cell">
                                        Jenis
                                    </th>
                                    <th className="px-4 py-2.5 font-medium">
                                        Status
                                    </th>
                                    <th className="hidden px-4 py-2.5 font-medium sm:table-cell">
                                        Potongan
                                    </th>
                                    <th className="px-4 py-2.5 text-right font-medium">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {contents.map((row) => (
                                    <tr
                                        key={`${row.type}-${row.id}`}
                                        className="hover:bg-accent/40"
                                    >
                                        <td className="px-4 py-2.5">
                                            <div className="flex items-center gap-2">
                                                <span className="truncate font-medium text-foreground">
                                                    {row.title}
                                                </span>
                                                {!row.is_published && (
                                                    <span className="shrink-0 rounded bg-amber-500/10 px-1.5 py-0.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                                                        Draf
                                                    </span>
                                                )}
                                            </div>
                                            <span className="text-xs text-muted-foreground">
                                                {timeAgo(row.last_indexed_at)}
                                            </span>
                                        </td>
                                        <td className="hidden px-4 py-2.5 text-muted-foreground md:table-cell">
                                            {row.type_label}
                                        </td>
                                        <td className="px-4 py-2.5">
                                            <span
                                                className={`rounded-full border px-2 py-0.5 text-xs font-medium ${statusStyles[row.indexing_status ?? 'pending'] ?? 'border-border'}`}
                                            >
                                                {statusLabels[
                                                    row.indexing_status ??
                                                        'pending'
                                                ] ?? row.indexing_status}
                                            </span>
                                        </td>
                                        <td className="hidden px-4 py-2.5 text-muted-foreground tabular-nums sm:table-cell">
                                            {row.chunks}
                                        </td>
                                        <td className="px-4 py-2.5 text-right">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => reindexOne(row)}
                                            >
                                                <RefreshCw className="size-3.5" />
                                                <span className="sr-only">
                                                    Indeks ulang
                                                </span>
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>

                <section className="space-y-3">
                    <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                        Telemetri terbaru
                    </h2>

                    <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-xs">
                        <table className="w-full min-w-[640px] text-sm">
                            <thead className="bg-muted/50 text-left text-xs text-muted-foreground uppercase">
                                <tr>
                                    <th className="px-4 py-2.5 font-medium">
                                        Waktu
                                    </th>
                                    <th className="px-4 py-2.5 font-medium">
                                        Operasi
                                    </th>
                                    <th className="px-4 py-2.5 font-medium">
                                        Referensi
                                    </th>
                                    <th className="px-4 py-2.5 text-right font-medium">
                                        Embed
                                    </th>
                                    <th className="px-4 py-2.5 text-right font-medium">
                                        Vector
                                    </th>
                                    <th className="px-4 py-2.5 text-right font-medium">
                                        LLM
                                    </th>
                                    <th className="px-4 py-2.5 text-right font-medium">
                                        Total
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {telemetry.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={7}
                                            className="px-4 py-8 text-center text-muted-foreground"
                                        >
                                            Belum ada telemetri. Ajukan
                                            pertanyaan ke chatbot.
                                        </td>
                                    </tr>
                                ) : (
                                    telemetry.map((log) => (
                                        <tr key={log.id}>
                                            <td className="px-4 py-2.5 text-xs whitespace-nowrap text-muted-foreground">
                                                {timeAgo(log.created_at)}
                                            </td>
                                            <td className="px-4 py-2.5">
                                                {operationLabels[
                                                    log.operation
                                                ] ?? log.operation}
                                            </td>
                                            <td className="max-w-[14rem] truncate px-4 py-2.5 text-xs text-muted-foreground">
                                                {log.reference_id ?? '—'}
                                            </td>
                                            <td className="px-4 py-2.5 text-right tabular-nums">
                                                {ms(log.embedding_ms)}
                                            </td>
                                            <td className="px-4 py-2.5 text-right tabular-nums">
                                                {ms(log.vector_db_ms)}
                                            </td>
                                            <td className="px-4 py-2.5 text-right tabular-nums">
                                                {ms(log.llm_ms)}
                                            </td>
                                            <td className="px-4 py-2.5 text-right font-medium tabular-nums">
                                                {ms(log.total_ms)}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </>
    );
}

RagDashboard.layout = {
    breadcrumbs: [{ title: 'RAG & Indeks', href: ragIndex() }],
};

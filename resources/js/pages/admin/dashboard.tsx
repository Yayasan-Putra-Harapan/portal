import { Head, Link, usePage } from '@inertiajs/react';
import {
    Activity,
    AlertTriangle,
    ArrowRight,
    ArrowUpRight,
    CalendarDays,
    CheckCircle2,
    CircleDashed,
    Database,
    FileText,
    GraduationCap,
    Images,
    Info,
    Layers,
    ListChecks,
    Megaphone,
    Newspaper,
    PenLine,
    Plus,
    ShieldCheck,
    Sparkles,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
    HumasSyncStatusCard,
    type HumasSyncStatusData,
} from '@/components/admin/humas-sync-status';
import { dashboard } from '@/routes/admin';
import { index as agendaIndex } from '@/routes/admin/agenda';
import { index as announcementsIndex } from '@/routes/admin/announcements';
import { index as galleryIndex } from '@/routes/admin/gallery';
import { create as galleryCreate } from '@/routes/admin/gallery';
import { index as newsIndex } from '@/routes/admin/news';
import { create as programCreate } from '@/routes/admin/programs';
import { index as programsIndex } from '@/routes/admin/programs';
import { index as profileIndex } from '@/routes/admin/profile';
import { index as ragIndex } from '@/routes/admin/rag';
import type { Auth } from '@/types';

type IndexingCounts = {
    pending: number;
    processing: number;
    indexed: number;
    failed: number;
};

type TypeCount = {
    type: string;
    label: string;
    total: number;
    published: number;
    drafts: number;
    scheduled: number;
    indexing: IndexingCounts;
};

type GalleryStats = {
    total: number;
    published: number;
    drafts: number;
};

type LatencyStats = {
    avg_ms: number | null;
    p95_ms: number | null;
    count: number;
};

type TrendPoint = {
    date: string;
    label: string;
    chats: number;
    indexing: number;
};

type RagOverview = {
    chunks: number;
    sources: number;
    chat: LatencyStats & {
        total: number;
        answered: number;
        refused: number;
        last_7_days: number;
    };
    indexing: LatencyStats;
    qdrant: {
        available: boolean;
        status?: string;
        points?: number;
        dimension?: number;
        error?: string;
    };
    trend: TrendPoint[];
};

type RecentItem = {
    type: string;
    label: string;
    id: number | null;
    title: string | null;
    is_published: boolean | null;
    updated_at: string | null;
};

type Upcoming = {
    id: number;
    title: string;
    starts_at: string;
    location: string | null;
    unit: string | null;
};

type Props = {
    counts: TypeCount[];
    gallery: GalleryStats;
    galleryCount: number;
    totals: {
        entries: number;
        content: number;
        published: number;
        drafts: number;
        scheduled: number;
        indexed: number;
        pending: number;
        processing: number;
        failed: number;
        queued_jobs: number;
        failed_jobs: number;
    };
    recent: RecentItem[];
    upcoming: Upcoming[];
    humasSync: HumasSyncStatusData;
    rag: RagOverview;
    announcementsExpiring: number;
};

type Alert = {
    tone: 'danger' | 'warning' | 'info';
    title: string;
    detail: string;
    href?: string;
    action?: string;
};

const typeMeta: Record<string, { icon: LucideIcon; href: string }> = {
    news: { icon: Newspaper, href: newsIndex.url() },
    announcement: {
        icon: Megaphone,
        href: announcementsIndex.url(),
    },
    agenda: { icon: CalendarDays, href: agendaIndex.url() },
    program: { icon: GraduationCap, href: programsIndex.url() },
    profile: { icon: Info, href: profileIndex.url() },
};

const indexingMeta: Array<{
    key: keyof IndexingCounts;
    label: string;
    tone: string;
}> = [
    {
        key: 'indexed',
        label: 'terindeks',
        tone: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
    },
    {
        key: 'pending',
        label: 'antre',
        tone: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400',
    },
    {
        key: 'processing',
        label: 'proses',
        tone: 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400',
    },
    {
        key: 'failed',
        label: 'gagal',
        tone: 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400',
    },
];

const skippedLabels: Record<string, string> = {
    news: 'berita',
    announcements: 'pengumuman',
    agenda: 'agenda',
};

const alertTones: Record<
    Alert['tone'],
    { box: string; icon: string; Icon: LucideIcon }
> = {
    danger: {
        box: 'border-red-500/25 bg-red-500/10 text-red-700 dark:text-red-400',
        icon: 'text-red-500',
        Icon: AlertTriangle,
    },
    warning: {
        box: 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400',
        icon: 'text-amber-500',
        Icon: AlertTriangle,
    },
    info: {
        box: 'border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-400',
        icon: 'text-sky-500',
        Icon: Activity,
    },
};

function num(value: number): string {
    return value.toLocaleString('id-ID');
}

function ms(value: number | null): string {
    if (value === null) {
        return '—';
    }

    if (value < 1000) {
        return `${Math.round(value)} ms`;
    }

    return `${(value / 1000).toFixed(1)} dtk`;
}

function greeting(): string {
    const hour = new Date().getHours();

    if (hour < 11) {
        return 'Selamat pagi';
    }

    if (hour < 15) {
        return 'Selamat siang';
    }

    if (hour < 19) {
        return 'Selamat sore';
    }

    return 'Selamat malam';
}

function formatTimestamp(value: string | null): string {
    if (!value) {
        return 'Belum pernah';
    }

    return new Date(value).toLocaleString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function relative(value: string | null): string {
    if (!value) {
        return 'Belum pernah';
    }

    const diff = Date.now() - new Date(value).getTime();
    const minutes = Math.round(diff / 60000);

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

    const days = Math.round(hours / 24);

    if (days < 30) {
        return `${days} hari lalu`;
    }

    return new Date(value).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

function eventDate(value: string): {
    day: string;
    month: string;
} {
    const date = new Date(value);

    return {
        day: date.toLocaleDateString('id-ID', { day: '2-digit' }),
        month: date
            .toLocaleDateString('id-ID', { month: 'short' })
            .replace('.', ''),
    };
}

function syncIsStale(value: string | null): boolean {
    if (!value) {
        return false;
    }

    return Date.now() - new Date(value).getTime() > 10 * 60 * 1000;
}

export default function Dashboard({
    counts,
    gallery,
    totals,
    recent,
    upcoming,
    humasSync,
    rag,
    announcementsExpiring,
}: Props) {
    const { auth } = usePage<{ auth: Auth }>().props;
    const firstName = auth.user.name.split(' ')[0];

    const indexedRatio =
        totals.content === 0
            ? 0
            : Math.round((totals.indexed / totals.content) * 100);

    const kpis: Array<{
        label: string;
        value: string;
        hint: string;
        icon: LucideIcon;
        tone: string;
        progress?: number;
    }> = [
        {
            label: 'Total konten',
            value: num(totals.entries),
            hint: `${num(totals.content)} konten · ${num(gallery.total)} galeri`,
            icon: Layers,
            tone: 'text-primary',
        },
        {
            label: 'Terbit',
            value: num(totals.published),
            hint:
                totals.scheduled > 0
                    ? `${num(totals.scheduled)} terjadwal`
                    : 'tampil di portal',
            icon: CheckCircle2,
            tone: 'text-emerald-500',
        },
        {
            label: 'Draf',
            value: num(totals.drafts),
            hint: 'belum terbit',
            icon: PenLine,
            tone: 'text-amber-500',
        },
        {
            label: 'Terindeks AI',
            value: num(totals.indexed),
            hint: `${indexedRatio}% dari ${num(totals.content)} konten`,
            icon: CircleDashed,
            tone: 'text-sky-500',
            progress: indexedRatio,
        },
        {
            label: 'Antrean job',
            value: num(totals.queued_jobs),
            hint:
                totals.failed_jobs > 0
                    ? `${num(totals.failed_jobs)} job gagal`
                    : 'tidak ada kegagalan',
            icon: ListChecks,
            tone:
                totals.failed_jobs > 0
                    ? 'text-red-500'
                    : 'text-muted-foreground',
        },
        {
            label: 'Titik Qdrant',
            value: rag.qdrant.available
                ? num(rag.qdrant.points ?? 0)
                : 'Offline',
            hint: rag.qdrant.available
                ? `${num(rag.qdrant.dimension ?? 0)} dimensi`
                : (rag.qdrant.error ?? 'Tidak dapat dihubungi'),
            icon: Database,
            tone: rag.qdrant.available ? 'text-emerald-500' : 'text-red-500',
        },
    ];

    const alerts: Alert[] = [];

    if (humasSync.last_error !== null) {
        alerts.push({
            tone: 'danger',
            title: 'Sinkronisasi Humas gagal',
            detail: humasSync.last_error,
            href: newsIndex.url(),
            action: 'Lihat konten',
        });
    } else if (humasSync.last_success_at === null) {
        alerts.push({
            tone: 'warning',
            title: 'Humas belum pernah tersinkron',
            detail: 'Jalankan sinkronisasi agar berita, pengumuman, dan agenda terisi.',
        });
    } else if (syncIsStale(humasSync.last_success_at)) {
        alerts.push({
            tone: 'warning',
            title: 'Sinkronisasi Humas tertunda',
            detail: `Terakhir berhasil ${formatTimestamp(humasSync.last_success_at)}.`,
        });
    }

    if (humasSync.skipped_prune.length > 0) {
        const labels = humasSync.skipped_prune
            .map((key) => skippedLabels[key] ?? key)
            .join(', ');

        alerts.push({
            tone: 'warning',
            title: 'Prune data lama dilewati',
            detail: `Humas mengembalikan daftar ${labels} kosong; data mirror dipertahankan.`,
        });
    }

    if (totals.failed_jobs > 0) {
        alerts.push({
            tone: 'danger',
            title: `${num(totals.failed_jobs)} job antrean gagal`,
            detail: 'Periksa antrean dan jalankan ulang job yang gagal.',
            href: ragIndex.url(),
            action: 'Panel RAG',
        });
    }

    if (!rag.qdrant.available) {
        alerts.push({
            tone: 'danger',
            title: 'Vector database tidak tersedia',
            detail: rag.qdrant.error ?? 'Qdrant tidak dapat dihubungi.',
            href: ragIndex.url(),
            action: 'Panel RAG',
        });
    }

    if (totals.failed > 0) {
        alerts.push({
            tone: 'danger',
            title: `${num(totals.failed)} konten gagal diindeks`,
            detail: 'Buka panel RAG untuk mengindeks ulang konten bermasalah.',
            href: ragIndex.url(),
            action: 'Panel RAG',
        });
    }

    if (totals.pending > 0 || totals.processing > 0) {
        alerts.push({
            tone: 'info',
            title: 'Indeks AI masih diproses',
            detail: `${num(totals.pending)} menunggu · ${num(totals.processing)} sedang diproses.`,
            href: ragIndex.url(),
            action: 'Panel RAG',
        });
    }

    if (announcementsExpiring > 0) {
        alerts.push({
            tone: 'warning',
            title: `${num(announcementsExpiring)} pengumuman segera berakhir`,
            detail: 'Kedaluwarsa dalam 3 hari ke depan.',
            href: announcementsIndex.url(),
            action: 'Lihat pengumuman',
        });
    }

    const recentItems = recent.filter((item) => item.title);
    const maxTrend = Math.max(
        1,
        ...rag.trend.map((day) => Math.max(day.chats, day.indexing)),
    );
    const successRate =
        rag.chat.total > 0
            ? Math.round((rag.chat.answered / rag.chat.total) * 100)
            : null;
    const trendIndexing = rag.trend.reduce((sum, day) => sum + day.indexing, 0);

    return (
        <>
            <Head title="Dasbor" />

            <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 md:px-6 md:py-6">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div className="space-y-1">
                        <p className="text-sm font-medium text-muted-foreground">
                            {greeting()}, {firstName}
                        </p>
                        <h1 className="font-display text-3xl tracking-tight text-foreground">
                            Pusat pantau portal
                        </h1>
                        <p className="text-xs text-muted-foreground">
                            Ringkasan konten, sinkronisasi Humas, antrean, dan
                            indeks AI dalam satu layar.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <Link
                            href={ragIndex.url()}
                            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-foreground shadow-xs transition-colors hover:bg-accent"
                        >
                            <Sparkles className="size-4 text-primary" />
                            Panel RAG
                        </Link>
                        <Link
                            href={galleryCreate.url()}
                            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-foreground shadow-xs transition-colors hover:bg-accent"
                        >
                            <Images className="size-4" />
                            Unggah galeri
                        </Link>
                        <Link
                            href={programCreate.url()}
                            className="inline-flex items-center gap-2 rounded-lg bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
                        >
                            <Plus className="size-4" />
                            Tambah program
                        </Link>
                    </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                    {kpis.map((stat) => (
                        <div
                            key={stat.label}
                            className="flex flex-col rounded-xl border border-border bg-card p-4 shadow-xs"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="truncate text-xs font-medium text-muted-foreground">
                                    {stat.label}
                                </span>
                                <stat.icon
                                    className={`size-4 shrink-0 ${stat.tone}`}
                                />
                            </div>
                            <p className="mt-2 font-display text-2xl leading-none text-foreground tabular-nums">
                                {stat.value}
                            </p>
                            <p
                                className="mt-1.5 truncate text-[0.7rem] text-muted-foreground"
                                title={stat.hint}
                            >
                                {stat.hint}
                            </p>
                            {stat.progress !== undefined && (
                                <div className="mt-auto pt-2">
                                    <div className="h-1 overflow-hidden rounded-full bg-muted">
                                        <div
                                            className="h-full rounded-full bg-sky-500 transition-all"
                                            style={{
                                                width: `${stat.progress}%`,
                                            }}
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                <div className="grid gap-4 lg:grid-cols-12">
                    <div className="space-y-4 lg:col-span-8">
                        <section className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
                            <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
                                <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                    <Layers className="size-4 text-primary" />
                                    Konten & status indeks
                                </h2>
                                <Link
                                    href={ragIndex.url()}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                                >
                                    Buka panel RAG
                                    <ArrowRight className="size-3" />
                                </Link>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[600px] text-sm">
                                    <thead className="bg-muted/50 text-left text-[0.65rem] text-muted-foreground uppercase">
                                        <tr>
                                            <th className="px-4 py-2 font-medium">
                                                Jenis
                                            </th>
                                            <th className="px-3 py-2 text-right font-medium">
                                                Total
                                            </th>
                                            <th className="px-3 py-2 text-right font-medium">
                                                Terbit
                                            </th>
                                            <th className="px-3 py-2 text-right font-medium">
                                                Draf
                                            </th>
                                            <th className="px-4 py-2 font-medium">
                                                Status indeks
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {counts.map((count) => {
                                            const meta = typeMeta[count.type];
                                            const Icon = meta?.icon ?? FileText;
                                            const chips = indexingMeta.filter(
                                                (entry) =>
                                                    count.indexing[entry.key] >
                                                    0,
                                            );

                                            return (
                                                <tr
                                                    key={count.type}
                                                    className="hover:bg-accent/40"
                                                >
                                                    <td className="px-4 py-2.5">
                                                        <Link
                                                            href={
                                                                meta?.href ??
                                                                '#'
                                                            }
                                                            className="group inline-flex items-center gap-2 font-medium text-foreground"
                                                        >
                                                            <span className="grid size-7 shrink-0 place-items-center rounded-md bg-accent text-accent-foreground">
                                                                <Icon className="size-3.5" />
                                                            </span>
                                                            <span className="group-hover:text-primary">
                                                                {count.label}
                                                            </span>
                                                            <ArrowUpRight className="size-3 text-muted-foreground/50 group-hover:text-primary" />
                                                        </Link>
                                                    </td>
                                                    <td className="px-3 py-2.5 text-right font-medium text-foreground tabular-nums">
                                                        {num(count.total)}
                                                    </td>
                                                    <td className="px-3 py-2.5 text-right text-emerald-700 tabular-nums dark:text-emerald-400">
                                                        {num(count.published)}
                                                    </td>
                                                    <td className="px-3 py-2.5 text-right text-muted-foreground tabular-nums">
                                                        {num(count.drafts)}
                                                        {count.scheduled >
                                                            0 && (
                                                            <span className="ml-1 text-[0.65rem] text-sky-600 dark:text-sky-400">
                                                                (
                                                                {
                                                                    count.scheduled
                                                                }{' '}
                                                                jadwal)
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-2.5">
                                                        {chips.length === 0 ? (
                                                            <span className="text-xs text-muted-foreground">
                                                                —
                                                            </span>
                                                        ) : (
                                                            <div className="flex flex-wrap gap-1">
                                                                {chips.map(
                                                                    (entry) => (
                                                                        <span
                                                                            key={
                                                                                entry.key
                                                                            }
                                                                            className={`rounded-full border px-1.5 py-0.5 text-[0.65rem] font-medium tabular-nums ${entry.tone}`}
                                                                        >
                                                                            {
                                                                                count
                                                                                    .indexing[
                                                                                    entry
                                                                                        .key
                                                                                ]
                                                                            }{' '}
                                                                            {
                                                                                entry.label
                                                                            }
                                                                        </span>
                                                                    ),
                                                                )}
                                                            </div>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        <tr className="hover:bg-accent/40">
                                            <td className="px-4 py-2.5">
                                                <Link
                                                    href={galleryIndex.url()}
                                                    className="group inline-flex items-center gap-2 font-medium text-foreground"
                                                >
                                                    <span className="grid size-7 shrink-0 place-items-center rounded-md bg-accent text-accent-foreground">
                                                        <Images className="size-3.5" />
                                                    </span>
                                                    <span className="group-hover:text-primary">
                                                        Galeri
                                                    </span>
                                                    <ArrowUpRight className="size-3 text-muted-foreground/50 group-hover:text-primary" />
                                                </Link>
                                            </td>
                                            <td className="px-3 py-2.5 text-right font-medium text-foreground tabular-nums">
                                                {num(gallery.total)}
                                            </td>
                                            <td className="px-3 py-2.5 text-right text-emerald-700 tabular-nums dark:text-emerald-400">
                                                {num(gallery.published)}
                                            </td>
                                            <td className="px-3 py-2.5 text-right text-muted-foreground tabular-nums">
                                                {num(gallery.drafts)}
                                            </td>
                                            <td className="px-4 py-2.5 text-xs text-muted-foreground">
                                                Tidak diindeks AI
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </section>

                        <section className="rounded-xl border border-border bg-card p-4 shadow-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                    <Sparkles className="size-4 text-primary" />
                                    Pemantauan AI & RAG
                                </h2>
                                <Link
                                    href={ragIndex.url()}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                                >
                                    Detail pipeline
                                    <ArrowRight className="size-3" />
                                </Link>
                            </div>

                            <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                                <div className="rounded-lg border border-border bg-background/50 px-3 py-2.5">
                                    <p className="text-[0.65rem] font-medium text-muted-foreground uppercase">
                                        Potongan vektor
                                    </p>
                                    <p className="mt-1 font-display text-xl leading-none text-foreground tabular-nums">
                                        {num(rag.chunks)}
                                    </p>
                                    <p className="mt-1 text-[0.7rem] text-muted-foreground">
                                        {num(rag.sources)} sumber konten
                                    </p>
                                </div>
                                <div className="rounded-lg border border-border bg-background/50 px-3 py-2.5">
                                    <p className="text-[0.65rem] font-medium text-muted-foreground uppercase">
                                        Tanya jawab
                                    </p>
                                    <p className="mt-1 font-display text-xl leading-none text-foreground tabular-nums">
                                        {num(rag.chat.total)}
                                    </p>
                                    <p className="mt-1 text-[0.7rem] text-muted-foreground">
                                        {num(rag.chat.last_7_days)} dalam 7 hari
                                    </p>
                                </div>
                                <div className="rounded-lg border border-border bg-background/50 px-3 py-2.5">
                                    <p className="text-[0.65rem] font-medium text-muted-foreground uppercase">
                                        Latensi jawaban
                                    </p>
                                    <p className="mt-1 font-display text-xl leading-none text-foreground tabular-nums">
                                        {ms(rag.chat.avg_ms)}
                                    </p>
                                    <p className="mt-1 text-[0.7rem] text-muted-foreground">
                                        p95 {ms(rag.chat.p95_ms)}
                                    </p>
                                </div>
                                <div className="rounded-lg border border-border bg-background/50 px-3 py-2.5">
                                    <p className="text-[0.65rem] font-medium text-muted-foreground uppercase">
                                        Terlayani
                                    </p>
                                    <p className="mt-1 font-display text-xl leading-none text-foreground tabular-nums">
                                        {successRate === null
                                            ? '—'
                                            : `${successRate}%`}
                                    </p>
                                    <p className="mt-1 text-[0.7rem] text-muted-foreground">
                                        {num(rag.chat.answered)} dijawab ·{' '}
                                        {num(rag.chat.refused)} ditolak
                                    </p>
                                </div>
                            </div>

                            <div className="mt-3 grid gap-3 lg:grid-cols-[1.2fr_1fr]">
                                <div className="rounded-lg border border-border bg-background/50 p-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <p className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                                            <Activity className="size-3.5 text-primary" />
                                            Aktivitas 7 hari
                                        </p>
                                        <div className="flex items-center gap-3 text-[0.65rem] text-muted-foreground">
                                            <span className="inline-flex items-center gap-1">
                                                <span className="size-2 rounded-full bg-primary" />
                                                Tanya jawab
                                            </span>
                                            <span className="inline-flex items-center gap-1">
                                                <span className="size-2 rounded-full bg-sky-500/70" />
                                                Indeks ({num(trendIndexing)})
                                            </span>
                                        </div>
                                    </div>

                                    <div className="mt-2 flex h-24 items-end gap-2">
                                        {rag.trend.map((day) => (
                                            <div
                                                key={day.date}
                                                className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
                                            >
                                                <div className="flex h-16 w-full items-end justify-center gap-0.5">
                                                    <div
                                                        title={`${day.chats} tanya jawab`}
                                                        className="w-1.5 max-w-[0.4rem] rounded-t bg-primary transition-all"
                                                        style={{
                                                            height: `${day.chats === 0 ? 0 : Math.max(8, Math.round((day.chats / maxTrend) * 100))}%`,
                                                        }}
                                                    />
                                                    <div
                                                        title={`${day.indexing} indeks`}
                                                        className="w-1.5 max-w-[0.4rem] rounded-t bg-sky-500/70 transition-all"
                                                        style={{
                                                            height: `${day.indexing === 0 ? 0 : Math.max(8, Math.round((day.indexing / maxTrend) * 100))}%`,
                                                        }}
                                                    />
                                                </div>
                                                <span className="text-[0.65rem] text-muted-foreground">
                                                    {day.label}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <dl className="space-y-2 rounded-lg border border-border bg-background/50 p-3 text-xs">
                                    <div className="flex items-center justify-between gap-2">
                                        <dt className="text-muted-foreground">
                                            Kemajuan indeks
                                        </dt>
                                        <dd className="font-medium text-foreground tabular-nums">
                                            {num(totals.indexed)} /{' '}
                                            {num(totals.content)} konten
                                        </dd>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                        <dt className="text-muted-foreground">
                                            Latensi indeks
                                        </dt>
                                        <dd className="font-medium text-foreground tabular-nums">
                                            {ms(rag.indexing.avg_ms)} · p95{' '}
                                            {ms(rag.indexing.p95_ms)}
                                        </dd>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                        <dt className="text-muted-foreground">
                                            Antrean indeks
                                        </dt>
                                        <dd className="font-medium text-foreground tabular-nums">
                                            {num(totals.pending)} antre ·{' '}
                                            {num(totals.processing)} proses ·{' '}
                                            {num(totals.failed)} gagal
                                        </dd>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                        <dt className="text-muted-foreground">
                                            Qdrant
                                        </dt>
                                        <dd>
                                            <span
                                                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.65rem] font-medium ${
                                                    rag.qdrant.available
                                                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                                                        : 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400'
                                                }`}
                                            >
                                                <span
                                                    className={`size-1.5 rounded-full ${rag.qdrant.available ? 'bg-emerald-500' : 'bg-red-500'}`}
                                                />
                                                {rag.qdrant.available
                                                    ? `${rag.qdrant.status ?? 'aktif'} · ${num(rag.qdrant.points ?? 0)} titik`
                                                    : 'offline'}
                                            </span>
                                        </dd>
                                    </div>
                                </dl>
                            </div>
                        </section>
                    </div>

                    <div className="space-y-4 lg:col-span-4">
                        <section className="rounded-xl border border-border bg-card p-4 shadow-xs">
                            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                <ShieldCheck className="size-4 text-primary" />
                                Pusat perhatian
                            </h2>

                            {alerts.length === 0 ? (
                                <div className="mt-3 flex items-start gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2.5 text-xs text-emerald-700 dark:text-emerald-400">
                                    <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                                    <div>
                                        <p className="font-medium">
                                            Semua sistem normal
                                        </p>
                                        <p className="mt-0.5 opacity-80">
                                            Sinkronisasi Humas, antrean job,
                                            indeks AI, dan Qdrant beroperasi
                                            normal.
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                <ul className="mt-3 space-y-2">
                                    {alerts.map((alert) => {
                                        const tone = alertTones[alert.tone];
                                        const ToneIcon = tone.Icon;

                                        return (
                                            <li
                                                key={`${alert.title}-${alert.detail}`}
                                                className={`rounded-lg border px-3 py-2 text-xs ${tone.box}`}
                                            >
                                                <div className="flex items-start gap-2">
                                                    <ToneIcon
                                                        className={`mt-0.5 size-3.5 shrink-0 ${tone.icon}`}
                                                    />
                                                    <div className="min-w-0 flex-1">
                                                        <p className="font-medium">
                                                            {alert.title}
                                                        </p>
                                                        <p className="mt-0.5 line-clamp-2 opacity-80">
                                                            {alert.detail}
                                                        </p>
                                                        {alert.href && (
                                                            <Link
                                                                href={
                                                                    alert.href
                                                                }
                                                                className="mt-1 inline-flex items-center gap-1 font-medium underline-offset-2 hover:underline"
                                                            >
                                                                {alert.action ??
                                                                    'Selengkapnya'}
                                                                <ArrowUpRight className="size-3" />
                                                            </Link>
                                                        )}
                                                    </div>
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </section>

                        <HumasSyncStatusCard status={humasSync} />

                        <section className="rounded-xl border border-border bg-card p-4 shadow-xs">
                            <div className="flex items-center justify-between gap-2">
                                <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                    <CalendarDays className="size-4 text-primary" />
                                    Agenda mendatang
                                </h2>
                                <Link
                                    href={agendaIndex.url()}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                                >
                                    Semua
                                    <ArrowRight className="size-3" />
                                </Link>
                            </div>

                            {upcoming.length === 0 ? (
                                <p className="mt-3 rounded-lg border border-dashed border-border px-3 py-5 text-center text-xs text-muted-foreground">
                                    Belum ada agenda mendatang.
                                </p>
                            ) : (
                                <ul className="mt-2 divide-y divide-border">
                                    {upcoming.map((event) => {
                                        const date = eventDate(event.starts_at);

                                        return (
                                            <li
                                                key={event.id}
                                                className="flex items-center gap-3 py-2"
                                            >
                                                <div className="grid size-10 shrink-0 place-items-center rounded-lg border border-border bg-background leading-none">
                                                    <span className="font-display text-sm font-semibold text-foreground">
                                                        {date.day}
                                                    </span>
                                                    <span className="text-[0.55rem] font-medium tracking-wide text-muted-foreground uppercase">
                                                        {date.month}
                                                    </span>
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate text-sm font-medium text-foreground">
                                                        {event.title}
                                                    </p>
                                                    <p className="truncate text-xs text-muted-foreground">
                                                        {event.location ??
                                                            'Lokasi menyusul'}
                                                        {event.unit
                                                            ? ` · ${event.unit}`
                                                            : ''}
                                                    </p>
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </section>
                    </div>
                </div>

                <section className="space-y-2">
                    <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                        Aktivitas terbaru
                    </h2>

                    {recentItems.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-border bg-card px-4 py-6 text-center text-sm text-muted-foreground">
                            Belum ada konten yang diperbarui.
                        </div>
                    ) : (
                        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                            {recentItems.map((item) => {
                                const meta = typeMeta[item.type];
                                const Icon = meta?.icon ?? FileText;

                                return (
                                    <Link
                                        key={item.type}
                                        href={meta?.href ?? '#'}
                                        className="group flex min-w-0 flex-col gap-1.5 rounded-xl border border-border bg-card p-3 shadow-xs transition-colors hover:border-primary/40"
                                    >
                                        <span className="flex items-center justify-between gap-2 text-[0.65rem] font-medium text-muted-foreground">
                                            <span className="inline-flex items-center gap-1.5">
                                                <Icon className="size-3.5" />
                                                {item.label}
                                            </span>
                                            {item.is_published === false && (
                                                <span className="rounded bg-amber-500/10 px-1.5 py-0.5 font-medium text-amber-600 dark:text-amber-400">
                                                    Draf
                                                </span>
                                            )}
                                        </span>
                                        <span className="line-clamp-2 text-sm leading-snug font-medium text-foreground group-hover:text-primary">
                                            {item.title}
                                        </span>
                                        <span className="mt-auto text-[0.7rem] text-muted-foreground">
                                            {relative(item.updated_at)}
                                        </span>
                                    </Link>
                                );
                            })}
                        </div>
                    )}
                </section>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [{ title: 'Dasbor', href: dashboard() }],
};

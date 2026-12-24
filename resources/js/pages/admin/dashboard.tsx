import { Head, Link, usePage } from '@inertiajs/react';
import { AlertTriangle, Info, Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import {
    HumasSyncDot,
    skippedPruneLabels,
    type HumasSyncStatusData,
} from '@/components/admin/humas-sync-status';
import {
    AdminPage,
    PageHeader,
    Panel,
    PanelLink,
    StatStrip,
    StatusDot,
} from '@/components/admin/kit';
import { Button } from '@/components/ui/button';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import {
    formatDateTime,
    formatDuration,
    formatNumber,
    indexingStatus,
    tableClass,
    tbodyClass,
    theadClass,
    TIME_ZONE,
    timeAgo,
} from '@/lib/admin-ui';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes/admin';
import { index as agendaIndex } from '@/routes/admin/agenda';
import { index as announcementsIndex } from '@/routes/admin/announcements';
import {
    create as galleryCreate,
    index as galleryIndex,
} from '@/routes/admin/gallery';
import { index as newsIndex } from '@/routes/admin/news';
import { index as profileIndex } from '@/routes/admin/profile';
import {
    create as programCreate,
    index as programsIndex,
} from '@/routes/admin/programs';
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
};

const typeUrls: Record<string, string> = {
    news: newsIndex.url(),
    announcement: announcementsIndex.url(),
    agenda: agendaIndex.url(),
    program: programsIndex.url(),
    profile: profileIndex.url(),
};

const indexingKeys = ['failed', 'processing', 'pending', 'indexed'] as const;

const alertTones: Record<Alert['tone'], string> = {
    danger: 'text-red-600 dark:text-red-400',
    warning: 'text-amber-600 dark:text-amber-400',
    info: 'text-sky-600 dark:text-sky-400',
};

function greeting(): string {
    const hour = Number(
        new Date().toLocaleString('en-GB', {
            timeZone: TIME_ZONE,
            hour: '2-digit',
        }),
    );

    if (hour < 11) {
        return 'Selamat pagi';
    }

    if (hour < 15) {
        return 'Selamat siang';
    }

    return hour < 19 ? 'Selamat sore' : 'Selamat malam';
}

function syncIsStale(value: string): boolean {
    return Date.now() - new Date(value).getTime() > 10 * 60 * 1000;
}

function collectAlerts({
    totals,
    humasSync,
    rag,
    announcementsExpiring,
}: Props): Alert[] {
    const alerts: Alert[] = [];

    if (humasSync.last_error !== null) {
        alerts.push({
            tone: 'danger',
            title: 'Sinkronisasi Humas gagal',
            detail: humasSync.last_error,
            href: newsIndex.url(),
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
            detail: `Terakhir berhasil ${formatDateTime(humasSync.last_success_at)}.`,
        });
    }

    if (humasSync.skipped_prune.length > 0) {
        alerts.push({
            tone: 'warning',
            title: 'Data lama Humas tidak dihapus',
            detail: `Humas mengirim daftar ${skippedPruneLabels(humasSync)} yang kosong.`,
        });
    }

    if (totals.failed_jobs > 0) {
        alerts.push({
            tone: 'danger',
            title: `${formatNumber(totals.failed_jobs)} job antrean gagal`,
            detail: 'Periksa antrean dan jalankan ulang job yang gagal.',
            href: ragIndex.url(),
        });
    }

    if (!rag.qdrant.available) {
        alerts.push({
            tone: 'danger',
            title: 'Database vektor tidak tersedia',
            detail: rag.qdrant.error ?? 'Qdrant tidak dapat dihubungi.',
            href: ragIndex.url(),
        });
    }

    if (totals.failed > 0) {
        alerts.push({
            tone: 'danger',
            title: `${formatNumber(totals.failed)} konten gagal diindeks`,
            detail: 'Indeks ulang konten bermasalah di halaman RAG.',
            href: ragIndex.url(),
        });
    }

    if (totals.pending > 0 || totals.processing > 0) {
        alerts.push({
            tone: 'info',
            title: 'Indeks AI masih diproses',
            detail: `${formatNumber(totals.pending)} menunggu, ${formatNumber(totals.processing)} sedang diproses.`,
            href: ragIndex.url(),
        });
    }

    if (announcementsExpiring > 0) {
        alerts.push({
            tone: 'warning',
            title: `${formatNumber(announcementsExpiring)} pengumuman segera berakhir`,
            detail: 'Kedaluwarsa dalam 3 hari ke depan.',
            href: announcementsIndex.url(),
        });
    }

    return alerts;
}

export default function Dashboard(props: Props) {
    const { counts, gallery, totals, recent, upcoming, humasSync, rag } = props;
    const { auth } = usePage<{ auth: Auth }>().props;
    const alerts = collectAlerts(props);
    const recentItems = recent.filter((item) => item.title);
    const answeredRate =
        rag.chat.total > 0
            ? `${Math.round((rag.chat.answered / rag.chat.total) * 100)}%`
            : '—';

    return (
        <>
            <Head title="Dasbor" />

            <AdminPage>
                <PageHeader
                    title={`${greeting()}, ${auth.user.name.split(' ')[0]}`}
                    meta={
                        alerts.length === 0
                            ? 'Semua sistem berjalan normal.'
                            : undefined
                    }
                >
                    <Button asChild variant="outline" size="sm">
                        <Link href={galleryCreate.url()}>Unggah foto</Link>
                    </Button>
                    <Button asChild size="sm">
                        <Link href={programCreate.url()}>
                            <Plus />
                            Tambah program
                        </Link>
                    </Button>
                </PageHeader>

                {alerts.length > 0 && <AlertList alerts={alerts} />}

                <StatStrip
                    items={[
                        {
                            label: 'Terbit',
                            value: formatNumber(totals.published),
                            hint: `dari ${formatNumber(totals.entries)} entri`,
                        },
                        {
                            label: 'Draf',
                            value: formatNumber(totals.drafts),
                            hint: `${formatNumber(totals.scheduled)} terjadwal`,
                        },
                        {
                            label: 'Terindeks AI',
                            value: formatNumber(totals.indexed),
                            hint: `dari ${formatNumber(totals.content)} konten`,
                        },
                        {
                            label: 'Tanya jawab',
                            value: formatNumber(rag.chat.total),
                            hint: `${formatNumber(rag.chat.last_7_days)} dalam 7 hari`,
                        },
                        {
                            label: 'Terjawab',
                            value: answeredRate,
                            hint: `${formatNumber(rag.chat.answered)} dijawab, ${formatNumber(rag.chat.refused)} ditolak`,
                        },
                        {
                            label: 'Waktu jawab',
                            value: formatDuration(rag.chat.avg_ms),
                            hint: `p95 ${formatDuration(rag.chat.p95_ms)}`,
                        },
                    ]}
                />

                <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
                    <div className="grid gap-4">
                        <ContentTable counts={counts} gallery={gallery} />
                        <Panel
                            title="Aktivitas chatbot 7 hari"
                            action={
                                <PanelLink href={ragIndex.url()}>
                                    Detail RAG
                                </PanelLink>
                            }
                            className="px-4 py-3"
                        >
                            <ActivityChart trend={rag.trend} />
                        </Panel>
                    </div>

                    <div className="grid gap-4">
                        <Panel title="Sistem" className="px-4 py-1">
                            <dl className="divide-y divide-border">
                                <SystemRow label="Humas">
                                    <HumasSyncDot status={humasSync} />
                                </SystemRow>
                                <SystemRow label="Sinkron terakhir">
                                    {timeAgo(humasSync.last_success_at)}
                                </SystemRow>
                                <SystemRow label="Antrean job">
                                    <StatusDot
                                        tone={
                                            totals.failed_jobs > 0
                                                ? 'danger'
                                                : 'ok'
                                        }
                                    >
                                        {`${formatNumber(totals.queued_jobs)} antre, ${formatNumber(totals.failed_jobs)} gagal`}
                                    </StatusDot>
                                </SystemRow>
                                <SystemRow label="Qdrant">
                                    <StatusDot
                                        tone={
                                            rag.qdrant.available
                                                ? 'ok'
                                                : 'danger'
                                        }
                                    >
                                        {rag.qdrant.available
                                            ? `${formatNumber(rag.qdrant.points ?? 0)} titik`
                                            : 'Tidak tersedia'}
                                    </StatusDot>
                                </SystemRow>
                                <SystemRow label="Potongan vektor">
                                    {formatNumber(rag.chunks)} dari{' '}
                                    {formatNumber(rag.sources)} sumber
                                </SystemRow>
                                <SystemRow label="Waktu indeks">
                                    {formatDuration(rag.indexing.avg_ms)}, p95{' '}
                                    {formatDuration(rag.indexing.p95_ms)}
                                </SystemRow>
                            </dl>
                        </Panel>

                        <Panel
                            title="Agenda mendatang"
                            action={
                                <PanelLink href={agendaIndex.url()}>
                                    Semua
                                </PanelLink>
                            }
                            className="px-4 py-1"
                        >
                            {upcoming.length === 0 ? (
                                <p className="py-3 text-[13px] text-muted-foreground">
                                    Belum ada agenda mendatang.
                                </p>
                            ) : (
                                <ul className="divide-y divide-border">
                                    {upcoming.map((event) => (
                                        <li
                                            key={event.id}
                                            className="grid grid-cols-[3.25rem_1fr] gap-2 py-2"
                                        >
                                            <time
                                                dateTime={event.starts_at}
                                                className="text-[13px] font-semibold text-primary"
                                            >
                                                {new Date(
                                                    event.starts_at,
                                                ).toLocaleDateString('id-ID', {
                                                    timeZone: TIME_ZONE,
                                                    day: 'numeric',
                                                    month: 'short',
                                                })}
                                            </time>
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-medium">
                                                    {event.title}
                                                </p>
                                                <p className="truncate text-[13px] text-muted-foreground">
                                                    {event.location ??
                                                        'Lokasi menyusul'}
                                                    {event.unit
                                                        ? ` · ${event.unit}`
                                                        : ''}
                                                </p>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </Panel>

                        {recentItems.length > 0 && (
                            <Panel
                                title="Terakhir diperbarui"
                                className="px-4 py-1"
                            >
                                <ul className="divide-y divide-border">
                                    {recentItems.map((item) => (
                                        <li key={item.type} className="py-2">
                                            <Link
                                                href={typeUrls[item.type]}
                                                className="block truncate text-sm font-medium hover:text-primary"
                                            >
                                                {item.title}
                                            </Link>
                                            <p className="text-[13px] text-muted-foreground">
                                                {item.label}
                                                {item.is_published === false
                                                    ? ' (draf)'
                                                    : ''}
                                                , {timeAgo(item.updated_at)}
                                            </p>
                                        </li>
                                    ))}
                                </ul>
                            </Panel>
                        )}
                    </div>
                </div>
            </AdminPage>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [{ title: 'Dasbor', href: dashboard() }],
};

function AlertList({ alerts }: { alerts: Alert[] }) {
    return (
        <ul className="divide-y divide-border rounded-lg border border-border bg-muted">
            {alerts.map((alert) => {
                const Icon = alert.tone === 'info' ? Info : AlertTriangle;

                return (
                    <li
                        key={alert.title}
                        className="flex items-start gap-2.5 px-4 py-2 text-sm"
                    >
                        <Icon
                            aria-hidden="true"
                            className={cn(
                                'mt-0.5 size-4 shrink-0',
                                alertTones[alert.tone],
                            )}
                        />
                        <p className="min-w-0 flex-1 break-words">
                            <span className="font-semibold">{alert.title}</span>{' '}
                            <span className="text-muted-foreground">
                                {alert.detail}
                            </span>
                        </p>
                        {alert.href && (
                            <PanelLink href={alert.href}>Buka</PanelLink>
                        )}
                    </li>
                );
            })}
        </ul>
    );
}

function SystemRow({
    label,
    children,
}: {
    label: string;
    children: ReactNode;
}) {
    return (
        <div className="flex items-center justify-between gap-3 py-2 text-[13px]">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-right tabular-nums">{children}</dd>
        </div>
    );
}

function ContentTable({
    counts,
    gallery,
}: {
    counts: TypeCount[];
    gallery: GalleryStats;
}) {
    return (
        <Panel title="Konten" className="overflow-x-auto">
            <table className={tableClass}>
                <thead className={theadClass}>
                    <tr>
                        <th>Jenis</th>
                        <th className="text-right">Total</th>
                        <th className="text-right">Terbit</th>
                        <th className="text-right">Draf</th>
                        <th className="pl-8! max-sm:hidden">Indeks AI</th>
                    </tr>
                </thead>
                <tbody className={cn(tbodyClass, 'tabular-nums')}>
                    {counts.map((count) => (
                        <tr key={count.type}>
                            <td>
                                <Link
                                    href={typeUrls[count.type]}
                                    className="font-medium hover:text-primary"
                                >
                                    {count.label}
                                </Link>
                            </td>
                            <td className="text-right">
                                {formatNumber(count.total)}
                            </td>
                            <td className="text-right">
                                {formatNumber(count.published)}
                            </td>
                            <td className="text-right">
                                {formatNumber(count.drafts)}
                                {count.scheduled > 0 && (
                                    <span className="text-[13px] text-muted-foreground">
                                        {' '}
                                        ({count.scheduled} terjadwal)
                                    </span>
                                )}
                            </td>
                            <td className="pl-8! max-sm:hidden">
                                <span className="flex flex-wrap gap-x-4">
                                    {count.total === 0 && '—'}
                                    {indexingKeys
                                        .filter((key) => count.indexing[key])
                                        .map((key) => {
                                            const { label, tone } =
                                                indexingStatus(key);

                                            return (
                                                <StatusDot
                                                    key={key}
                                                    tone={tone}
                                                >
                                                    {count.indexing[key]}{' '}
                                                    {label.toLowerCase()}
                                                </StatusDot>
                                            );
                                        })}
                                </span>
                            </td>
                        </tr>
                    ))}
                    <tr>
                        <td>
                            <Link
                                href={galleryIndex.url()}
                                className="font-medium hover:text-primary"
                            >
                                Galeri
                            </Link>
                        </td>
                        <td className="text-right">
                            {formatNumber(gallery.total)}
                        </td>
                        <td className="text-right">
                            {formatNumber(gallery.published)}
                        </td>
                        <td className="text-right">
                            {formatNumber(gallery.drafts)}
                        </td>
                        <td className="pl-8! text-[13px] text-muted-foreground max-sm:hidden">
                            Tidak diindeks
                        </td>
                    </tr>
                </tbody>
            </table>
        </Panel>
    );
}

const activitySeries = [
    { key: 'chats', label: 'Tanya jawab', color: 'bg-chart-1' },
    { key: 'indexing', label: 'Indeks konten', color: 'bg-chart-2' },
] as const;

function ActivityChart({ trend }: { trend: TrendPoint[] }) {
    const peak = Math.max(
        1,
        ...trend.flatMap((day) => [day.chats, day.indexing]),
    );

    return (
        <>
            <ul className="flex flex-wrap gap-x-5 text-[13px] text-muted-foreground">
                {activitySeries.map((series) => (
                    <li
                        key={series.key}
                        className="inline-flex items-center gap-1.5"
                    >
                        <span
                            aria-hidden="true"
                            className={cn('size-2.5 rounded-xs', series.color)}
                        />
                        {series.label}
                    </li>
                ))}
            </ul>
            <div className="mt-2 flex">
                {trend.map((day) => (
                    <Tooltip key={day.date}>
                        <TooltipTrigger asChild>
                            <button
                                type="button"
                                aria-label={`${day.label}: ${day.chats} tanya jawab, ${day.indexing} indeks konten`}
                                className="min-w-0 flex-1 cursor-default rounded-md outline-none hover:bg-muted focus-visible:bg-muted"
                            >
                                <span className="flex h-24 items-end justify-center gap-0.5 border-b border-input">
                                    {activitySeries.map((series) => (
                                        <span
                                            key={series.key}
                                            className={cn(
                                                'w-3 rounded-t-sm sm:w-4',
                                                series.color,
                                            )}
                                            style={{
                                                height: `${(day[series.key] / peak) * 92}%`,
                                            }}
                                        />
                                    ))}
                                </span>
                                <span className="block py-1 text-[13px] text-muted-foreground">
                                    {day.label}
                                </span>
                            </button>
                        </TooltipTrigger>
                        <TooltipContent>
                            {activitySeries.map((series) => (
                                <p key={series.key} className="tabular-nums">
                                    {series.label}: {day[series.key]}
                                </p>
                            ))}
                        </TooltipContent>
                    </Tooltip>
                ))}
            </div>
        </>
    );
}

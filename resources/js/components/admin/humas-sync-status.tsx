import { AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react';

export type HumasSyncStatusData = {
    last_success_at: string | null;
    last_attempt_at: string | null;
    last_error: string | null;
    counts: {
        news: number;
        announcements: number;
        agenda: number;
        removed: number;
    };
    skipped_prune: string[];
};

const skippedLabels: Record<string, string> = {
    news: 'berita',
    announcements: 'pengumuman',
    agenda: 'agenda',
};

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

export function HumasSyncStatusCard({
    status,
    className = '',
}: {
    status: HumasSyncStatusData;
    className?: string;
}) {
    const failed = status.last_error !== null;
    const neverSynced = status.last_success_at === null;
    const badge = failed
        ? {
              label: 'Sinkronisasi gagal',
              tone: 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400',
              icon: AlertTriangle,
          }
        : neverSynced
          ? {
                label: 'Belum tersinkron',
                tone: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400',
                icon: RefreshCw,
            }
          : {
                label: 'Tersinkron',
                tone: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
                icon: CheckCircle2,
            };
    const BadgeIcon = badge.icon;

    return (
        <div
            className={
                'rounded-xl border border-border bg-card p-4 text-foreground shadow-xs ' +
                className
            }
        >
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground">
                        <RefreshCw className="size-4" />
                    </span>
                    <div>
                        <p className="text-sm font-medium">
                            Sinkronisasi konten Humas
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                            Terakhir berhasil:{' '}
                            {formatTimestamp(status.last_success_at)}
                            {' · '}
                            Percobaan terakhir:{' '}
                            {formatTimestamp(status.last_attempt_at)}
                        </p>
                    </div>
                </div>

                <span
                    className={
                        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ' +
                        badge.tone
                    }
                >
                    <BadgeIcon className="size-3.5" />
                    {badge.label}
                </span>
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                <div className="rounded-lg bg-surface-muted px-3 py-2">
                    <dt className="text-muted-foreground">Berita</dt>
                    <dd className="mt-0.5 text-sm font-medium tabular-nums">
                        {status.counts.news}
                    </dd>
                </div>
                <div className="rounded-lg bg-surface-muted px-3 py-2">
                    <dt className="text-muted-foreground">Pengumuman</dt>
                    <dd className="mt-0.5 text-sm font-medium tabular-nums">
                        {status.counts.announcements}
                    </dd>
                </div>
                <div className="rounded-lg bg-surface-muted px-3 py-2">
                    <dt className="text-muted-foreground">Agenda</dt>
                    <dd className="mt-0.5 text-sm font-medium tabular-nums">
                        {status.counts.agenda}
                    </dd>
                </div>
                <div className="rounded-lg bg-surface-muted px-3 py-2">
                    <dt className="text-muted-foreground">Dihapus</dt>
                    <dd className="mt-0.5 text-sm font-medium tabular-nums">
                        {status.counts.removed}
                    </dd>
                </div>
            </dl>

            {failed && (
                <p className="mt-3 rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs leading-relaxed text-red-700 dark:text-red-400">
                    {status.last_error}
                </p>
            )}

            {status.skipped_prune.length > 0 && (
                <p className="mt-3 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-700 dark:text-amber-400">
                    Penghapusan data lama dilewati untuk{' '}
                    {status.skipped_prune
                        .map((key) => skippedLabels[key] ?? key)
                        .join(', ')}{' '}
                    karena Humas mengembalikan daftar kosong. Data mirror
                    dipertahankan.
                </p>
            )}
        </div>
    );
}

import { StatusDot } from '@/components/admin/kit';
import { formatDateTime, formatNumber } from '@/lib/admin-ui';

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

const contentLabels: Record<string, string> = {
    news: 'berita',
    announcements: 'pengumuman',
    agenda: 'agenda',
};

export function skippedPruneLabels(status: HumasSyncStatusData): string {
    return status.skipped_prune
        .map((key) => contentLabels[key] ?? key)
        .join(', ');
}

export function HumasSyncDot({ status }: { status: HumasSyncStatusData }) {
    if (status.last_error !== null) {
        return <StatusDot tone="danger">Gagal</StatusDot>;
    }

    if (status.last_success_at === null) {
        return <StatusDot tone="warning">Belum tersinkron</StatusDot>;
    }

    return <StatusDot tone="ok">Tersinkron</StatusDot>;
}

/** One quiet line about the Humas mirror; problems add a line below. */
export function HumasSyncLine({ status }: { status: HumasSyncStatusData }) {
    const { news, announcements, agenda, removed } = status.counts;

    return (
        <div className="space-y-1 text-[13px] text-muted-foreground">
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <HumasSyncDot status={status} />
                {status.last_success_at && (
                    <span>
                        Terakhir berhasil{' '}
                        {formatDateTime(status.last_success_at)}
                    </span>
                )}
                {status.last_attempt_at && (
                    <span>
                        Dicoba terakhir {formatDateTime(status.last_attempt_at)}
                    </span>
                )}
                {status.last_success_at && (
                    <span>
                        {formatNumber(news)} berita,{' '}
                        {formatNumber(announcements)} pengumuman,{' '}
                        {formatNumber(agenda)} agenda, {formatNumber(removed)}{' '}
                        dihapus
                    </span>
                )}
            </p>
            {status.last_error !== null && (
                <p className="text-destructive">{status.last_error}</p>
            )}
            {status.skipped_prune.length > 0 && (
                <p>
                    Data lama tidak dihapus karena Humas mengirim daftar{' '}
                    {skippedPruneLabels(status)} yang kosong.
                </p>
            )}
        </div>
    );
}

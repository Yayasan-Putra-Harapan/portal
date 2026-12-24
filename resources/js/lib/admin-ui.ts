/** Shared class names and formatters of the admin panel. */

export const panelClass = 'rounded-lg border border-border bg-card';

/** Native select and textarea, matching the Input component. */
export const controlClass =
    'w-full rounded-md border border-input bg-card px-3 text-sm text-foreground outline-none transition-[color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 aria-invalid:border-destructive';

export const chipClass = (active: boolean): string =>
    `rounded-md border px-2.5 py-1 text-[13px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40 ${
        active
            ? 'border-primary bg-primary text-primary-foreground'
            : 'border-input bg-card hover:border-primary'
    }`;

export const tableClass = 'w-full text-sm';

export const theadClass =
    'border-b border-border bg-muted text-left text-[13px] text-muted-foreground [&_th]:h-9 [&_th]:px-3 [&_th]:font-medium [&_th:first-child]:pl-4 [&_th:last-child]:pr-4';

export const tbodyClass =
    'divide-y divide-border [&_td]:px-3 [&_td]:py-2 [&_td:first-child]:pl-4 [&_td:last-child]:pr-4 [&_tr]:hover:bg-muted/60';

export type Tone = 'ok' | 'info' | 'warning' | 'danger' | 'neutral';

const indexingStatuses: Record<string, { label: string; tone: Tone }> = {
    pending: { label: 'Antre', tone: 'warning' },
    processing: { label: 'Diproses', tone: 'info' },
    indexed: { label: 'Terindeks', tone: 'ok' },
    failed: { label: 'Gagal', tone: 'danger' },
};

export function indexingStatus(status: string | null): {
    label: string;
    tone: Tone;
} {
    return (
        indexingStatuses[status ?? 'pending'] ?? {
            label: status ?? '—',
            tone: 'neutral',
        }
    );
}

/** Fixed zone, so server and browser print the same time. */
export const TIME_ZONE = 'Asia/Jakarta';

export function formatNumber(value: number): string {
    return value.toLocaleString('id-ID');
}

export function formatDate(value: string | null): string {
    return value
        ? new Date(value).toLocaleDateString('id-ID', {
              timeZone: TIME_ZONE,
              day: 'numeric',
              month: 'short',
              year: 'numeric',
          })
        : '—';
}

export function formatDateTime(value: string | null): string {
    return value
        ? new Date(value).toLocaleString('id-ID', {
              timeZone: TIME_ZONE,
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
          })
        : 'Belum pernah';
}

export function formatDuration(ms: number | null): string {
    if (ms === null) {
        return '—';
    }

    return ms < 1000
        ? `${Math.round(ms)} ms`
        : `${(ms / 1000).toFixed(1).replace('.', ',')} dtk`;
}

export function timeAgo(value: string | null): string {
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

    const days = Math.round(hours / 24);

    return days < 30 ? `${days} hari lalu` : formatDate(value);
}

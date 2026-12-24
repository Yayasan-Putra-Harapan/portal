import { Link } from '@inertiajs/react';
import type { PortalPagination as PaginationMeta } from '@/types';

type Props = {
    pagination?: PaginationMeta;
};

export function PortalPagination({ pagination }: Props) {
    if (!pagination || pagination.last_page <= 1) {
        return null;
    }

    const linkClass =
        'inline-flex items-center rounded-full border border-line bg-paper px-4 py-2 text-sm text-ink/70 transition-colors hover:border-forest hover:text-forest';
    const disabledClass =
        'inline-flex items-center rounded-full border border-line/60 px-4 py-2 text-sm text-ink/30';

    return (
        <nav
            aria-label="Navigasi halaman"
            className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 text-sm text-ink/60"
        >
            <span>
                Halaman {pagination.current_page} dari {pagination.last_page}
                {pagination.from !== null && pagination.to !== null && (
                    <>
                        {' · '}
                        {pagination.from}–{pagination.to} dari{' '}
                        {pagination.total}
                    </>
                )}
            </span>
            <div className="flex items-center gap-2">
                {pagination.prev_page_url ? (
                    <Link
                        href={pagination.prev_page_url}
                        preserveScroll
                        className={linkClass}
                    >
                        Sebelumnya
                    </Link>
                ) : (
                    <span className={disabledClass}>Sebelumnya</span>
                )}
                {pagination.next_page_url ? (
                    <Link
                        href={pagination.next_page_url}
                        preserveScroll
                        className={linkClass}
                    >
                        Berikutnya
                    </Link>
                ) : (
                    <span className={disabledClass}>Berikutnya</span>
                )}
            </div>
        </nav>
    );
}

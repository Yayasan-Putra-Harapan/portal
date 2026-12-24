import type { ReactNode } from 'react';
import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { PortalMotif } from '@/components/portal/portal-motif';
import { dateParts } from '@/data/portal';
import { container, heading, textLink } from '@/lib/portal-ui';
import { cn } from '@/lib/utils';

type LinkHref = React.ComponentProps<typeof Link>['href'];

export function MoreLink({
    href,
    children,
}: {
    href: LinkHref;
    children: ReactNode;
}) {
    return (
        <Link
            href={href}
            className={cn(
                'group inline-flex items-center gap-2 py-1 text-base font-semibold',
                textLink,
            )}
        >
            {children}
            <ArrowRight
                className="size-4 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
            />
        </Link>
    );
}

export function EmptyState({ children }: { children: ReactNode }) {
    return (
        <div className="flex items-center gap-5 rounded-2xl bg-awan p-7">
            <span
                aria-hidden="true"
                className="khatam size-12 shrink-0 bg-langit"
            />
            <div className="max-w-xl text-base leading-relaxed">{children}</div>
        </div>
    );
}

/** Calendar tile with day, month, and year. */
export function DateTile({
    date,
    className = 'bg-langit',
}: {
    date: string | null;
    className?: string;
}) {
    const parts = date ? dateParts(date) : null;

    return (
        <time
            dateTime={date ?? undefined}
            className={cn(
                'block w-[4.75rem] self-start rounded-xl py-3 text-center text-nila',
                className,
            )}
        >
            <span className="block font-kufi text-3xl leading-none font-bold">
                {parts?.day ?? '–'}
            </span>
            <span className="mt-1 block text-sm font-semibold">
                {parts ? `${parts.month} ${parts.year}` : 'Menyusul'}
            </span>
        </time>
    );
}

/** Yellow closing band that invites visitors to act. */
export function CtaBand({
    title,
    lead,
    children,
}: {
    title: string;
    lead: string;
    children: ReactNode;
}) {
    return (
        <section className="relative isolate overflow-hidden bg-kunyit text-nila">
            <PortalMotif variant="khatam" className="-z-10 opacity-[0.08]" />
            <div
                className={cn(
                    container,
                    'flex flex-col gap-9 py-16 md:py-20 lg:flex-row lg:items-end lg:justify-between',
                )}
            >
                <div>
                    <h2 className={cn(heading, 'max-w-2xl')}>{title}</h2>
                    <p className="mt-5 max-w-xl text-lg leading-relaxed">
                        {lead}
                    </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-3">{children}</div>
            </div>
        </section>
    );
}

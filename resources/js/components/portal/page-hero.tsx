import { usePage } from '@inertiajs/react';
import { useRef } from 'react';
import { PortalMotif } from '@/components/portal/portal-motif';
import { gsap, prefersReducedMotion, useGSAP } from '@/lib/gsap';
import { pageTone, toneClasses } from '@/lib/page-tone';
import { container } from '@/lib/portal-ui';
import { cn } from '@/lib/utils';

/**
 * Opening band of every public page except the home page. The colour
 * comes from `pageTone`, shared with the header; `art` is a tile wall that fills the right side (desktop) or
 * the bottom (mobile) up to the edges.
 */
export function PageHero({
    title,
    lead,
    art,
    children,
}: {
    title: string;
    lead?: string;
    art?: React.ReactNode;
    children?: React.ReactNode;
}) {
    const { url } = usePage();
    const scope = useRef<HTMLElement>(null);

    useGSAP(
        () => {
            if (prefersReducedMotion() || !scope.current) {
                return;
            }

            gsap.from('[data-hero-item]', {
                y: 24,
                opacity: 0,
                duration: 0.7,
                ease: 'power3.out',
                stagger: 0.1,
                clearProps: 'transform,opacity',
            });

            const tiles = gsap.utils.toArray<SVGElement>(
                '[data-hero-tile]',
                scope.current,
            );

            if (tiles.length > 0) {
                gsap.from(tiles, {
                    scale: 0,
                    transformOrigin: '50% 50%',
                    duration: 0.8,
                    ease: 'power3.out',
                    stagger: { amount: 0.7, from: 'end' },
                    clearProps: 'transform',
                });
            }
        },
        { scope },
    );

    return (
        <section
            ref={scope}
            className={cn(
                'relative isolate overflow-hidden',
                toneClasses[pageTone(url)],
            )}
        >
            <PortalMotif variant="khatam" className="-z-10 opacity-[0.08]" />
            <div
                className={cn(
                    container,
                    'py-14 md:py-20',
                    art &&
                        'lg:flex lg:min-h-[min(42rem,calc(100svh-4.5rem))] lg:items-center',
                )}
            >
                <div className={cn(art && 'lg:w-[43%]')}>
                    <h1
                        data-hero-item
                        className={cn(
                            'max-w-4xl font-kufi font-bold tracking-tight break-words',
                            art
                                ? 'text-[clamp(2.4rem,4.6vw,4.25rem)] leading-[1.08]'
                                : 'text-[clamp(2.3rem,5.2vw,4.5rem)] leading-[1.06]',
                        )}
                    >
                        {title}
                    </h1>
                    {lead && (
                        <p
                            data-hero-item
                            className="mt-6 max-w-2xl text-lg leading-relaxed"
                        >
                            {lead}
                        </p>
                    )}
                    {children && (
                        <div data-hero-item className="mt-8">
                            {children}
                        </div>
                    )}
                </div>
            </div>

            {art && (
                <div className="relative h-[80vw] max-h-[34rem] w-full max-lg:overflow-hidden lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:max-h-none lg:w-[52%]">
                    {art}
                </div>
            )}
        </section>
    );
}

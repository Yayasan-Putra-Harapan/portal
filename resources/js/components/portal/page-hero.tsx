import { useRef } from 'react';
import { gsap, prefersReducedMotion, useGSAP } from '@/lib/gsap';

export function PageHero({
    title,
    lead,
    children,
}: {
    title: string;
    lead: string;
    children?: React.ReactNode;
}) {
    const scope = useRef<HTMLElement>(null);

    useGSAP(
        () => {
            if (prefersReducedMotion() || !scope.current) {
                return;
            }

            const items = scope.current.querySelectorAll('[data-hero-item]');

            gsap.from(items, {
                y: 24,
                opacity: 0,
                duration: 0.7,
                ease: 'power3.out',
                stagger: 0.1,
            });
        },
        { scope },
    );

    return (
        <section
            ref={scope}
            className="relative isolate overflow-hidden border-b border-line bg-bone"
        >
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-[40%] -right-[12%] -z-10 aspect-square w-[52vw] rounded-full border border-line/70"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-[20%] -right-[6%] -z-10 aspect-square w-[34vw] rounded-full bg-sand/60"
            />

            <div className="mx-auto max-w-6xl px-5 py-16 md:py-24">
                <h1
                    data-hero-item
                    className="max-w-4xl font-display text-4xl leading-[1.02] tracking-tight md:text-6xl"
                >
                    {title}
                </h1>
                <p
                    data-hero-item
                    className="mt-6 max-w-2xl text-base leading-relaxed text-ink/70 md:text-lg"
                >
                    {lead}
                </p>
                {children && (
                    <div data-hero-item className="mt-8">
                        {children}
                    </div>
                )}
            </div>
        </section>
    );
}

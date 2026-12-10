import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useRef, type RefObject } from 'react';

gsap.registerPlugin(useGSAP, ScrollTrigger);

export { gsap, ScrollTrigger, useGSAP };

/** True when the user asks for reduced motion. */
export function prefersReducedMotion(): boolean {
    return (
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
}

/** Time between two consecutive cards in the same reveal group. */
const GROUP_STAGGER = 0.18;

/**
 * Reveal every `[data-reveal]` descendant of `scope` as it enters the
 * viewport: each group (elements sharing the same parent) animates as a
 * staggered batch, so a row of cards arrives one by one instead of all at
 * once. Elements without the attribute are untouched; with reduced motion
 * (or no GSAP) nothing hides.
 */
export function useReveal(scope: RefObject<HTMLElement | null>): void {
    const hasRun = useRef(false);

    useGSAP(
        () => {
            if (prefersReducedMotion() || !scope.current || hasRun.current) {
                return;
            }

            hasRun.current = true;

            const targets = Array.from(
                scope.current.querySelectorAll<HTMLElement>('[data-reveal]'),
            );

            // Group the targets by their parent element: a row/grid of cards
            // reveals as one timeline, everything else reveals on its own.
            const groups = new Map<Element, HTMLElement[]>();

            targets.forEach((el) => {
                const parent = el.parentElement ?? scope.current!;
                const bucket = groups.get(parent);

                if (bucket) {
                    bucket.push(el);
                } else {
                    groups.set(parent, [el]);
                }
            });

            groups.forEach((elements) => {
                const trigger = elements[0];

                gsap.from(elements, {
                    opacity: 0,
                    y: 36,
                    duration: 0.85,
                    ease: 'power2.out',
                    stagger: elements.length > 1 ? GROUP_STAGGER : 0,
                    clearProps: 'transform',
                    scrollTrigger: {
                        trigger,
                        start: 'top 85%',
                        once: true,
                    },
                });
            });

            ScrollTrigger.refresh();
        },
        { scope },
    );
}

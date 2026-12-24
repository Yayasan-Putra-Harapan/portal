import type { PortalUnit } from '@/types/portal';
import { PortalImage } from '@/components/portal/portal-image';
import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { useRef, useState } from 'react';
import { gsap, prefersReducedMotion, useGSAP } from '@/lib/gsap';
import { unitTone } from '@/lib/unit-tone';
import { cn } from '@/lib/utils';
import { units as unitsPage } from '@/routes/public';

const TILE_COUNT = 8;

/** With six units, the top and bottom tiles stay unlabelled for symmetry. */
const SIX_UNIT_SLOTS = [1, 2, 3, 5, 6, 7];

/** Radius ratio between the tips and the inner corners of an {8/2} star. */
const INNER_RATIO = Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8);

/** How far each tile shrinks towards its own centre to leave a grout line. */
const GROUT = 0.035;

type Point = { x: number; y: number };

/** Point at `radius` (percent of the box), clockwise from the top. */
function polar(radius: number, degrees: number): Point {
    const angle = (degrees * Math.PI) / 180;

    return {
        x: 50 + radius * Math.sin(angle),
        y: 50 - radius * Math.cos(angle),
    };
}

/** The eight kite tiles that surround the photo and complete the star. */
const tiles = Array.from({ length: TILE_COUNT }, (_, index) => {
    const angle = (360 / TILE_COUNT) * index;
    const corners = [
        polar(50, angle),
        polar(50 * INNER_RATIO, angle + 22.5),
        polar(50 * INNER_RATIO ** 2, angle),
        polar(50 * INNER_RATIO, angle - 22.5),
    ];
    const center = {
        x: corners.reduce((sum, point) => sum + point.x, 0) / corners.length,
        y: corners.reduce((sum, point) => sum + point.y, 0) / corners.length,
    };
    const points = corners
        .map((point) => {
            const x = point.x + (center.x - point.x) * GROUT;
            const y = point.y + (center.y - point.y) * GROUT;

            return `${x.toFixed(2)}% ${y.toFixed(2)}%`;
        })
        .join(', ');

    // Diagonal tiles are widest near their outer corner, so labels sit there.
    const label = polar(index % 2 === 0 ? 37 : 39, angle);

    return {
        clipPath: `polygon(${points})`,
        left: `${label.x.toFixed(2)}%`,
        top: `${label.y.toFixed(2)}%`,
    };
});

/**
 * The yayasan's eight-point star, built from its units: every tile is one
 * unit, and choosing a tile shows that unit in the middle.
 */
export function UnitStar({ units }: { units: PortalUnit[] }) {
    const starUnits = units.slice(0, TILE_COUNT);
    const [activeSlug, setActiveSlug] = useState('sd');
    const active =
        starUnits.find((unit) => unit.slug === activeSlug) ?? starUnits[0];
    const unitAt = (tileIndex: number): PortalUnit | undefined =>
        starUnits[
            starUnits.length === SIX_UNIT_SLOTS.length
                ? SIX_UNIT_SLOTS.indexOf(tileIndex)
                : tileIndex
        ];
    const scope = useRef<HTMLDivElement>(null);

    useGSAP(
        () => {
            if (prefersReducedMotion()) {
                return;
            }

            gsap.from('[data-star-tile]', {
                scale: 1.7,
                rotation: 75,
                opacity: 0,
                duration: 1.1,
                ease: 'power3.out',
                stagger: 0.07,
                clearProps: 'transform,opacity',
            });
            gsap.from('[data-star-photo]', {
                scale: 0.5,
                opacity: 0,
                duration: 1.2,
                ease: 'power3.out',
                clearProps: 'transform,opacity',
            });
        },
        { scope },
    );

    if (!active) {
        return null;
    }

    return (
        <div ref={scope} className="mx-auto w-full max-w-[36rem]">
            <div className="relative aspect-square">
                <div data-star-photo className="absolute inset-[12.4%]">
                    <div className="khatam size-full rotate-[22.5deg] bg-nila">
                        <PortalImage
                            sizes="(min-width: 768px) 1056px, 173vw"
                            key={active.slug}
                            src={active.photo}
                            alt={active.photoAlt ?? active.name}
                            fetchPriority="high"
                            className="khatam-photo size-full -rotate-[22.5deg] object-cover"
                        />
                    </div>
                </div>

                {tiles.map((tile, index) => {
                    const unit = unitAt(index);

                    if (!unit) {
                        return (
                            <span
                                key={tile.clipPath}
                                data-star-tile
                                aria-hidden="true"
                                className="absolute inset-0 bg-langit"
                                style={{ clipPath: tile.clipPath }}
                            />
                        );
                    }

                    const isActive = unit.slug === active.slug;

                    return (
                        <button
                            key={unit.slug}
                            type="button"
                            data-star-tile
                            aria-pressed={isActive}
                            aria-label={`Tampilkan ${unit.name}`}
                            onClick={() => setActiveSlug(unit.slug)}
                            className={cn(
                                'group absolute inset-0 cursor-pointer transition-[scale] duration-300 ease-out hover:scale-[1.04] focus-visible:scale-[1.07] motion-reduce:transition-none',
                                unitTone(unit.slug),
                                isActive && 'scale-[1.04]',
                            )}
                            style={{ clipPath: tile.clipPath }}
                        >
                            <span
                                className={cn(
                                    'absolute w-min -translate-1/2 text-center font-kufi leading-[1.15] font-bold decoration-2 underline-offset-4 group-focus-visible:underline group-aria-pressed:underline',
                                    unit.level.includes(' ')
                                        ? 'text-[clamp(0.625rem,2.8vw,0.95rem)] lg:text-[clamp(0.75rem,1.05vw,0.95rem)]'
                                        : 'text-[clamp(0.8rem,3.6vw,1.125rem)]',
                                )}
                                style={{ left: tile.left, top: tile.top }}
                            >
                                {unit.level}
                            </span>
                        </button>
                    );
                })}
            </div>

            <div
                aria-live="polite"
                className="mt-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 lg:pr-12"
            >
                <div>
                    <p className="font-kufi text-lg font-bold">{active.name}</p>
                    <p className="mt-1 text-[15px] text-white/90">
                        {active.ages}. {active.tagline}
                    </p>
                </div>
                <Link
                    href={`${unitsPage().url}#${active.slug}`}
                    className="group inline-flex items-center gap-2 py-1 text-[15px] font-semibold underline decoration-kunyit decoration-2 underline-offset-[6px]"
                >
                    Lihat unit ini
                    <ArrowRight
                        className="size-4 transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                    />
                </Link>
            </div>
        </div>
    );
}

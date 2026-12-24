import type { PortalUnit } from '@/types/portal';
import { crossPath, starPath } from '@/components/portal/tile-wall';

const COLUMNS = 3;

/** SVG counterpart of `unitTone`: star fill and label colour per unit. */
const starTones: Record<string, { star: string; label: string }> = {
    tpa: { star: 'fill-kunyit-muda', label: 'fill-nila' },
    pg: { star: 'fill-kunyit', label: 'fill-nila' },
    tk: { star: 'fill-kunyit-tua', label: 'fill-nila' },
    sd: { star: 'fill-delima', label: 'fill-white' },
    smp: { star: 'fill-nila', label: 'fill-white' },
    sma: { star: 'fill-white', label: 'fill-nila' },
};

/**
 * Tile wall in which every full star is one unit and links to its section.
 * Unlabelled tiles run past the edges, so the wall fills any hero size.
 */
export function UnitTileWall({ units }: { units: PortalUnit[] }) {
    const rows = Math.ceil(units.length / COLUMNS);
    const isUnitCell = (column: number, row: number) =>
        column >= 0 &&
        column < COLUMNS &&
        row >= 0 &&
        row * COLUMNS + column < units.length;
    const fillerRows = Array.from({ length: rows + 5 }, (_, i) => i - 2);
    const fillerColumns = [0, 1, 2, 3, 4, 5, 6, 7];

    return (
        <svg
            role="group"
            aria-label="Langsung ke jenjang"
            viewBox={`-6 -26 ${COLUMNS * 100 + 32} ${rows * 100 + 52}`}
            preserveAspectRatio="xMinYMid meet"
            className="size-full overflow-visible"
        >
            <g aria-hidden="true">
                {fillerRows.flatMap((row) =>
                    fillerColumns.map((column) => (
                        <g key={`${column}-${row}`}>
                            {column > 0 && (
                                <path
                                    data-hero-tile
                                    d={crossPath(column, row)}
                                    className="fill-laut"
                                />
                            )}
                            {!isUnitCell(column, row) && (
                                <path
                                    data-hero-tile
                                    d={starPath(column, row)}
                                    className="fill-white/45"
                                />
                            )}
                        </g>
                    )),
                )}
            </g>
            {units.map((unit, index) => {
                const column = index % COLUMNS;
                const row = Math.floor(index / COLUMNS);
                const tone = starTones[unit.slug] ?? starTones.sma;

                return (
                    <a
                        key={unit.slug}
                        href={`#${unit.slug}`}
                        data-hero-tile
                        aria-label={`${unit.name}, ${unit.ages}`}
                        className="group outline-none"
                    >
                        <g className="origin-center transition-transform duration-300 ease-out [transform-box:fill-box] group-hover:scale-[1.07] group-focus-visible:scale-[1.07] motion-reduce:transition-none">
                            <path
                                d={starPath(column, row)}
                                className={tone.star}
                            />
                            <text
                                x={column * 100 + 50}
                                y={row * 100 + 52}
                                textAnchor="middle"
                                className={`font-kufi text-[19px] font-bold decoration-2 underline-offset-4 group-hover:underline group-focus-visible:underline ${tone.label}`}
                            >
                                {unit.level}
                            </text>
                            <text
                                x={column * 100 + 50}
                                y={row * 100 + 66}
                                textAnchor="middle"
                                className={`text-[9.5px] font-medium ${tone.label}`}
                            >
                                {unit.ages}
                            </text>
                        </g>
                    </a>
                );
            })}
        </svg>
    );
}

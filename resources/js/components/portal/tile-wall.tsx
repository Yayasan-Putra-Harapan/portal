import { useId } from 'react';
import { imageVariant } from '@/lib/image-variants';

/**
 * Star-and-cross tiling: eight-point stars on a 100-unit grid, with pointed
 * crosses filling the gaps between them. Shapes are drawn slightly smaller
 * than their cell so the background shows through as grout.
 */
const PITCH = 100;
const GROUT = 0.965;

type Point = readonly [number, number];

const quarterStar: Point[] = [
    [0, -50],
    [14.65, -35.36],
    [35.36, -35.36],
    [35.36, -14.65],
];

const quarterCross: Point[] = [
    [0, -50],
    [14.65, -35.36],
    [14.65, -14.65],
    [35.36, -14.65],
];

/** Repeats a quarter four times around the centre (90° turns). */
function shapePath(quarter: Point[], centerX: number, centerY: number): string {
    const points = [0, 1, 2, 3].flatMap((turn) =>
        quarter.map(([x, y]) => {
            const [turnedX, turnedY] = [
                [x, y],
                [-y, x],
                [-x, -y],
                [y, -x],
            ][turn];

            return `${(centerX + turnedX * GROUT).toFixed(2)} ${(centerY + turnedY * GROUT).toFixed(2)}`;
        }),
    );

    return `M${points.join('L')}Z`;
}

/** Star in column/row; its centre sits in the middle of the cell. */
export function starPath(column: number, row: number): string {
    return shapePath(quarterStar, (column + 0.5) * PITCH, (row + 0.5) * PITCH);
}

/** Cross on the grid corner at the top left of column/row. */
export function crossPath(column: number, row: number): string {
    return shapePath(quarterCross, column * PITCH, row * PITCH);
}

type Tile = { shape: 'star' | 'cross'; column: number; row: number };

const tileKey = ({ shape, column, row }: Tile) => `${shape}-${column}-${row}`;

/** Every tile of the photo wall, column by column. */
const wallTiles: Tile[] = [0, 1, 2, 3, 4].flatMap((column) => [
    ...[0, 1, 2, 3].map((row): Tile => ({ shape: 'cross', column, row })),
    ...[0, 1, 2].map((row): Tile => ({ shape: 'star', column, row })),
]);

/**
 * One photo seen through a wall of tiles. Tiles listed in `colors` are solid
 * (a Tailwind `fill-*` class) or left out (null), which lets the wall crumble
 * towards the text.
 */
export function PhotoTileWall({
    src,
    alt,
    colors,
    focus = 'xMid',
}: {
    src: string;
    alt: string;
    colors: Record<string, string | null>;
    focus?: 'xMin' | 'xMid' | 'xMax';
}) {
    const clipId = `ubin-${useId().replace(/\W/g, '')}`;
    const path = (tile: Tile) =>
        (tile.shape === 'star' ? starPath : crossPath)(tile.column, tile.row);

    return (
        <svg
            role="img"
            aria-label={alt}
            viewBox="0 0 400 300"
            preserveAspectRatio="xMinYMid slice"
            className="size-full"
        >
            <clipPath id={clipId}>
                {wallTiles
                    .filter((tile) => colors[tileKey(tile)] === undefined)
                    .map((tile) => (
                        <path
                            key={tileKey(tile)}
                            data-hero-tile
                            d={path(tile)}
                        />
                    ))}
            </clipPath>
            <image
                href={imageVariant(src, 1200)}
                x={0}
                y={0}
                width={450}
                height={300}
                preserveAspectRatio={`${focus}YMid slice`}
                clipPath={`url(#${clipId})`}
            />
            {wallTiles.map((tile) => {
                const color = colors[tileKey(tile)];

                return color ? (
                    <path
                        key={tileKey(tile)}
                        data-hero-tile
                        d={path(tile)}
                        className={color}
                    />
                ) : null;
            })}
        </svg>
    );
}

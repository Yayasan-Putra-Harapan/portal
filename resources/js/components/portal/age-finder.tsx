import type { PortalUnit } from '@/types/portal';
import { PortalImage } from '@/components/portal/portal-image';
import { Link } from '@inertiajs/react';
import { ArrowUpRight } from 'lucide-react';
import { useId, useState } from 'react';
import { parseAgeRange, unitTone } from '@/lib/unit-tone';
import { cn } from '@/lib/utils';
import { units as unitsPage } from '@/routes/public';

const MAX_AGE = 18;

type AgedUnit = { unit: PortalUnit; from: number; to: number };

/** Packs units into as few rows as possible without overlapping ages. */
function packRows(units: AgedUnit[]): AgedUnit[][] {
    const rows: AgedUnit[][] = [];

    units.forEach((item) => {
        const row = rows.find((candidate) =>
            candidate.every(
                (other) => item.from >= other.to || item.to <= other.from,
            ),
        );

        if (row) {
            row.push(item);
        } else {
            rows.push([item]);
        }
    });

    return rows;
}

const percent = (age: number) => `${(age / MAX_AGE) * 100}%`;

/** Lets parents slide to their child's age and see which units take them. */
export function AgeFinder({ units }: { units: PortalUnit[] }) {
    const [age, setAge] = useState(12);
    const inputId = useId();

    const agedUnits = units.flatMap((unit): AgedUnit[] => {
        const range = parseAgeRange(unit.ages);

        return range ? [{ unit, from: range[0], to: range[1] }] : [];
    });
    const rows = packRows(agedUnits);
    const isMatch = (item: AgedUnit) => age >= item.from && age <= item.to;
    const matches = agedUnits.filter(isMatch);
    const ticks = [
        ...new Set(agedUnits.flatMap((item) => [item.from, item.to])),
    ].filter((tick) => tick <= MAX_AGE);

    return (
        <div>
            <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
                <label
                    htmlFor={inputId}
                    className="max-w-xl font-kufi text-[clamp(2rem,4.4vw,3.75rem)] leading-[1.08] font-bold tracking-tight text-balance"
                >
                    Umur anak Anda berapa sekarang?
                </label>
                <output
                    htmlFor={inputId}
                    className="flex items-baseline gap-3 font-kufi font-bold text-laut"
                >
                    <span className="text-[clamp(4.5rem,11vw,9rem)] leading-[0.8] tracking-tight">
                        {age}
                    </span>
                    <span className="text-2xl md:text-3xl">tahun</span>
                </output>
            </div>

            <div className="mt-12">
                <div aria-hidden="true" className="space-y-1.5 px-[1.375rem]">
                    {rows.map((row) => (
                        <div
                            key={row[0].unit.slug}
                            className="relative h-12 md:h-14"
                        >
                            {row.map((item) => (
                                <span
                                    key={item.unit.slug}
                                    className="absolute inset-y-0 px-px"
                                    style={{
                                        left: percent(item.from),
                                        width: percent(item.to - item.from),
                                    }}
                                >
                                    <span
                                        className={cn(
                                            'flex size-full items-center justify-center rounded-md text-center font-kufi text-[9.5px] leading-tight font-bold tracking-tighter transition-colors duration-300 sm:text-sm sm:tracking-normal md:text-base',
                                            isMatch(item)
                                                ? unitTone(item.unit.slug)
                                                : 'bg-awan text-nila/70',
                                            isMatch(item) &&
                                                item.unit.slug === 'sma' &&
                                                'ring-2 ring-nila ring-inset',
                                        )}
                                    >
                                        {item.unit.level}
                                    </span>
                                </span>
                            ))}
                        </div>
                    ))}
                </div>

                <input
                    id={inputId}
                    type="range"
                    min={0}
                    max={MAX_AGE}
                    step={1}
                    value={age}
                    aria-valuetext={`${age} tahun`}
                    onChange={(event) => setAge(Number(event.target.value))}
                    className="age-range mt-4 block h-12 w-full"
                />

                <div
                    aria-hidden="true"
                    className="relative mx-[1.375rem] h-6 text-sm text-nila/75 tabular-nums"
                >
                    {ticks.map((tick) => (
                        <span
                            key={tick}
                            className="absolute -translate-x-1/2"
                            style={{ left: percent(tick) }}
                        >
                            {tick}
                        </span>
                    ))}
                </div>
            </div>

            <div
                aria-live="polite"
                className="mt-10 flex flex-col gap-4 md:min-h-[30rem] md:flex-row"
            >
                {matches.map(({ unit }) => (
                    <Link
                        key={unit.slug}
                        href={`${unitsPage().url}#${unit.slug}`}
                        className={cn(
                            'group flex flex-1 flex-col overflow-hidden rounded-2xl',
                            unitTone(unit.slug),
                            unit.slug === 'sma' &&
                                'ring-2 ring-nila ring-inset',
                            matches.length === 1 && 'md:flex-row',
                        )}
                    >
                        <div
                            className={cn(
                                'overflow-hidden',
                                matches.length === 1
                                    ? 'aspect-[16/10] md:aspect-auto md:w-3/5'
                                    : 'aspect-[16/10]',
                            )}
                        >
                            <PortalImage
                                sizes="(min-width: 1024px) 40vw, 138vw"
                                src={unit.photo}
                                alt={unit.photoAlt ?? ''}
                                loading="lazy"
                                className="size-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none"
                            />
                        </div>
                        <div className="flex flex-1 flex-col p-6 md:p-7">
                            <h3 className="font-kufi text-xl leading-snug font-bold md:text-2xl">
                                {unit.name}
                            </h3>
                            <p className="mt-2 text-[15px]">{unit.ages}</p>
                            <ul className="mt-5 space-y-1.5 text-[15px] leading-snug">
                                {unit.programs.slice(0, 3).map((item) => (
                                    <li key={item} className="flex gap-2.5">
                                        <span
                                            aria-hidden="true"
                                            className="khatam mt-1 size-3 shrink-0 bg-current"
                                        />
                                        {item}
                                    </li>
                                ))}
                            </ul>
                            <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-[15px] font-semibold">
                                Kenali {unit.level}
                                <ArrowUpRight
                                    className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                                    aria-hidden="true"
                                />
                            </span>
                        </div>
                    </Link>
                ))}
            </div>
        </div>
    );
}

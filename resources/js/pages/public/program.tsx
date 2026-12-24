import type { MdmEkstrakurikuler } from '@/types/mdm';
import type { PortalProgramDetail } from '@/types/portal';
import { groupEkstrakurikuler } from '@/types/mdm';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { useRef, useState } from 'react';
import { PageHero } from '@/components/portal/page-hero';
import { PhotoTileWall } from '@/components/portal/tile-wall';
import { CtaBand, EmptyState } from '@/components/portal/portal-blocks';
import {
    buttonAccent,
    buttonDark,
    buttonOutline,
    chip,
    container,
    heading,
} from '@/lib/portal-ui';
import { cn } from '@/lib/utils';
import { useReveal } from '@/lib/gsap';
import { units as unitsPage } from '@/routes/public';

type Props = {
    ekstrakurikuler?: MdmEkstrakurikuler[];
    programs?: PortalProgramDetail[];
};

/** True when the body already opens with the (possibly cut-off) summary. */
function repeatsSummary(program: PortalProgramDetail): boolean {
    const plain = (text: string) =>
        text
            .replace(/<[^>]*>/g, ' ')
            .replace(/&nbsp;/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    const summary = plain(program.summary ?? '').replace(/(\.{3}|…)$/, '');

    return plain(program.body_html).startsWith(summary);
}

export default function PublicProgram({
    ekstrakurikuler = [],
    programs = [],
}: Props) {
    const { portalUnits, contact } = usePage().props;
    const scope = useRef<HTMLDivElement>(null);
    const [unitFilter, setUnitFilter] = useState<string | null>(null);

    useReveal(scope);

    const unitFilters: { code: string | null; label: string }[] = [
        { code: null, label: 'Semua unit' },
        ...portalUnits.map((unit) => ({
            code:
                unit.level.trim().replace(/\s+/g, '_').toUpperCase() ||
                unit.slug.replace(/-/g, '_').toUpperCase(),
            label: unit.level,
        })),
    ];

    const unitLabel = (code: string | null): string =>
        code === null
            ? ''
            : (unitFilters.find((filter) => filter.code === code)?.label ??
              code);

    const availableUnits = unitFilters.filter(
        (filter) =>
            filter.code === null ||
            ekstrakurikuler.some((item) => item.unit === filter.code),
    );

    const filtered =
        unitFilter === null
            ? ekstrakurikuler
            : ekstrakurikuler.filter((item) => item.unit === unitFilter);

    const groups = groupEkstrakurikuler(filtered);

    return (
        <div ref={scope}>
            <Head title="Program">
                <meta
                    name="description"
                    content="Program lintas jenjang Putra Harapan: tahfidz, boarding school, karakter, literasi numerasi, sains dan teknologi, serta beasiswa."
                />
            </Head>

            <PageHero
                title="Program yang dirawat lintas jenjang."
                lead="Sebagian dimulai sejak usia dini dan berlanjut sampai SMA. Semuanya bertujuan sama: pembiasaan yang bertahan."
                art={
                    <PhotoTileWall
                        src="/images/portal/sma-3.jpg"
                        alt="Siswa SMA Putra Harapan berlatih panahan"
                        focus="xMin"
                        colors={{
                            'cross-0-0': null,
                            'cross-0-1': null,
                            'cross-0-2': null,
                            'cross-0-3': null,
                            'star-0-0': 'fill-laut',
                            'star-0-1': null,
                            'star-0-2': 'fill-kunyit',
                            'cross-1-0': 'fill-langit',
                            'cross-1-3': 'fill-laut',
                            'star-1-2': 'fill-delima',
                            'cross-2-0': 'fill-kunyit',
                            'star-3-0': 'fill-laut',
                            'cross-3-3': 'fill-langit',
                            'star-3-2': 'fill-kunyit-tua',
                        }}
                    />
                }
            >
                <a href="#ekstrakurikuler" className={buttonAccent}>
                    Lihat ekstrakurikuler
                    <ArrowDown className="size-4" aria-hidden="true" />
                </a>
            </PageHero>

            {programs.length > 0 && (
                <nav aria-label="Daftar program" className="bg-awan">
                    <ul
                        className={cn(
                            container,
                            'flex flex-wrap gap-x-8 gap-y-3 py-6',
                        )}
                    >
                        {programs.map((program) => (
                            <li key={program.slug}>
                                <a
                                    href={`#${program.slug}`}
                                    className="block py-1 text-base font-semibold decoration-kunyit decoration-2 underline-offset-[6px] hover:underline"
                                >
                                    {program.title}
                                </a>
                            </li>
                        ))}
                    </ul>
                </nav>
            )}

            <section className={cn(container, 'py-16 md:py-24')}>
                {programs.length === 0 ? (
                    <EmptyState>Belum ada program yang ditampilkan.</EmptyState>
                ) : (
                    programs.map((program) => (
                        <article
                            key={program.slug}
                            id={program.slug}
                            className="grid scroll-mt-20 gap-x-20 gap-y-6 border-t-2 border-nila py-12 md:py-16 lg:grid-cols-[1fr_1.25fr]"
                        >
                            <div className="lg:sticky lg:top-28 lg:self-start">
                                <h2 className="font-kufi text-3xl leading-[1.15] font-bold tracking-tight md:text-4xl">
                                    {program.title}
                                </h2>
                                {program.unit && (
                                    <p className="mt-3 text-base font-semibold text-laut">
                                        {program.unit}
                                    </p>
                                )}
                                {program.summary &&
                                    !repeatsSummary(program) && (
                                        <p className="mt-4 max-w-md text-lg leading-relaxed text-nila/85">
                                            {program.summary}
                                        </p>
                                    )}
                            </div>
                            <div
                                className="prose-portal max-w-[42rem] text-lg!"
                                dangerouslySetInnerHTML={{
                                    __html: program.body_html,
                                }}
                            />
                        </article>
                    ))
                )}
            </section>

            {ekstrakurikuler.length > 0 && (
                <section id="ekstrakurikuler" className="scroll-mt-20 bg-awan">
                    <div className={cn(container, 'py-20 md:py-28')}>
                        <h2 className={cn(heading, 'max-w-3xl')}>
                            {ekstrakurikuler.length} kegiatan, dari tahfidz
                            sampai robotika.
                        </h2>
                        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-nila/85">
                            Setiap unit punya daftar kegiatannya sendiri. Pilih
                            jenjang untuk melihat apa saja yang bisa diikuti
                            siswa di luar jam belajar.
                        </p>
                        <div className="mt-8 flex flex-wrap gap-2">
                            {availableUnits.map((filter) => (
                                <button
                                    key={filter.label}
                                    type="button"
                                    onClick={() => setUnitFilter(filter.code)}
                                    aria-pressed={unitFilter === filter.code}
                                    className={chip(unitFilter === filter.code)}
                                >
                                    {filter.label}
                                </button>
                            ))}
                        </div>

                        <div className="mt-14 space-y-14">
                            {groups.map((group) => (
                                <div key={group.key}>
                                    <h3 className="flex flex-wrap items-baseline justify-between gap-3 border-b-2 border-nila pb-4">
                                        <span className="font-kufi text-2xl font-bold">
                                            {group.label}
                                        </span>
                                        <span className="text-base">
                                            {group.items.length} kegiatan
                                        </span>
                                    </h3>
                                    <ul className="mt-6 grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
                                        {group.items.map((item) => (
                                            <li
                                                key={item.id}
                                                className="flex gap-3.5"
                                            >
                                                <span
                                                    aria-hidden="true"
                                                    className="khatam mt-1.5 size-4 shrink-0 bg-laut"
                                                />
                                                <div>
                                                    <p className="text-lg leading-snug font-semibold">
                                                        {item.nama}
                                                    </p>
                                                    {item.deskripsi && (
                                                        <p className="mt-1 text-base leading-relaxed text-nila/80">
                                                            {item.deskripsi}
                                                        </p>
                                                    )}
                                                    {unitFilter === null &&
                                                        item.unit && (
                                                            <p className="mt-1 text-[15px] font-semibold text-laut">
                                                                {unitLabel(
                                                                    item.unit,
                                                                )}
                                                            </p>
                                                        )}
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            <CtaBand
                title="Lihat program di tiap jenjang."
                lead="Setiap unit menjalankan program bersama dengan penekanan dan pendampingan sesuai usia siswa."
            >
                <Link href={unitsPage()} className={buttonDark}>
                    Unit pendidikan
                    <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <a
                    href={contact.ppdb_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonOutline}
                >
                    Daftar PPDB
                </a>
            </CtaBand>
        </div>
    );
}

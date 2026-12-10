import type { MdmEkstrakurikuler } from '@/types/mdm';
import { groupEkstrakurikuler } from '@/types/mdm';
import { Head, Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { useRef, useState } from 'react';
import { PageHero } from '@/components/portal/page-hero';
import { ppdbUrl, programs } from '@/data/portal';
import { useReveal } from '@/lib/gsap';
import { units as unitsPage } from '@/routes/public';

type Props = {
    ekstrakurikuler?: MdmEkstrakurikuler[];
};

const unitFilters = [
    { code: null, label: 'Semua unit' },
    { code: 'PG', label: 'Playgroup' },
    { code: 'TK', label: 'TK' },
    { code: 'SD', label: 'SD' },
    { code: 'SMP', label: 'SMP' },
    { code: 'SMA', label: 'SMA' },
    { code: 'BOARDING', label: 'Boarding' },
];

export default function PublicProgram({ ekstrakurikuler = [] }: Props) {
    const scope = useRef<HTMLDivElement>(null);
    const [unitFilter, setUnitFilter] = useState<string | null>(null);

    useReveal(scope);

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
                lead="Sebagian program dimulai sejak PAUD dan berlanjut sampai SMA. Sebagian lain baru relevan ketika anak masuk asrama. Semuanya bertujuan sama: pembiasaan yang bertahan."
            >
                <nav
                    aria-label="Daftar program"
                    className="flex flex-wrap gap-x-5 gap-y-2 text-sm"
                >
                    {programs.map((program) => (
                        <a
                            key={program.slug}
                            href={`#${program.slug}`}
                            className="text-ink/65 underline decoration-line underline-offset-4 transition-colors hover:text-ink"
                        >
                            {program.title}
                        </a>
                    ))}
                </nav>
            </PageHero>

            <section className="mx-auto max-w-6xl px-5 py-20 md:py-28">
                <div className="space-y-16 md:space-y-24">
                    {programs.map((program) => (
                        <article
                            key={program.slug}
                            id={program.slug}
                            data-reveal
                            className="grid scroll-mt-24 gap-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16"
                        >
                            <div>
                                <h2 className="font-display text-3xl leading-tight tracking-tight md:text-4xl">
                                    {program.title}
                                </h2>
                                <p className="mt-3 text-sm text-moss">
                                    {program.units.join(' · ')}
                                </p>
                                <p className="mt-4 text-sm leading-relaxed text-ink/60">
                                    {program.summary}
                                </p>
                            </div>

                            <div className="space-y-4 text-base leading-relaxed text-ink/75">
                                {program.body.map((paragraph) => (
                                    <p key={paragraph}>{paragraph}</p>
                                ))}
                            </div>
                        </article>
                    ))}
                </div>
            </section>

            {ekstrakurikuler.length > 0 && (
                <section id="ekstrakurikuler" className="scroll-mt-24 bg-paper">
                    <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
                        <div
                            data-reveal
                            className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between"
                        >
                            <div className="max-w-2xl">
                                <h2 className="font-display text-3xl leading-tight tracking-tight md:text-5xl">
                                    {ekstrakurikuler.length} kegiatan, dari
                                    tahfidz sampai robotika.
                                </h2>
                                <p className="mt-4 text-sm leading-relaxed text-ink/65 md:text-base">
                                    Setiap unit punya daftar kegiatannya
                                    sendiri. Pilih jenjang untuk melihat apa
                                    saja yang bisa diikuti siswa di luar jam
                                    belajar.
                                </p>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                {availableUnits.map((filter) => {
                                    const active = unitFilter === filter.code;

                                    return (
                                        <button
                                            key={filter.label}
                                            type="button"
                                            onClick={() =>
                                                setUnitFilter(filter.code)
                                            }
                                            aria-pressed={active}
                                            className={
                                                'rounded-full px-4 py-2 text-sm transition-colors ' +
                                                (active
                                                    ? 'bg-forest text-bone'
                                                    : 'bg-sand/70 text-ink/75 hover:bg-sand hover:text-ink')
                                            }
                                        >
                                            {filter.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="mt-12 space-y-10">
                            {groups.map((group) => (
                                <div key={group.key} data-reveal>
                                    <h3 className="text-sm font-medium tracking-wide text-forest uppercase">
                                        {group.label}
                                    </h3>
                                    <ul className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                                        {group.items.map((item) => (
                                            <li
                                                key={item.id}
                                                className="flex gap-3"
                                            >
                                                <span
                                                    aria-hidden="true"
                                                    className="ring-bullet mt-2 shrink-0"
                                                />
                                                <div>
                                                    <p className="text-base text-ink">
                                                        {item.nama}
                                                    </p>
                                                    {item.deskripsi && (
                                                        <p className="mt-1 text-sm leading-relaxed text-ink/60">
                                                            {item.deskripsi}
                                                        </p>
                                                    )}
                                                    {unitFilter === null &&
                                                        item.unit && (
                                                            <p className="mt-1 text-sm text-moss">
                                                                {item.unit}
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

            <section className="bg-forest text-bone">
                <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-5 py-16 md:flex-row md:items-end md:py-20">
                    <div>
                        <h2 className="max-w-xl font-display text-3xl leading-tight tracking-tight md:text-5xl">
                            Lihat program di tiap jenjang.
                        </h2>
                        <p className="mt-4 max-w-lg text-sm leading-relaxed text-bone/70 md:text-base">
                            Setiap unit menjalankan program bersama dengan
                            penekanan dan pendampingan sesuai usia siswa.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <Link
                            href={unitsPage()}
                            className="inline-flex items-center gap-2 border border-bone/25 px-5 py-3 text-sm transition-colors hover:border-bone hover:bg-bone hover:text-forest"
                        >
                            Unit pendidikan
                        </Link>
                        <a
                            href={ppdbUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 bg-brass px-5 py-3 text-sm font-medium text-ink transition-colors hover:bg-bone"
                        >
                            Daftar PPDB
                            <ArrowRight className="size-4" aria-hidden="true" />
                        </a>
                    </div>
                </div>
            </section>
        </div>
    );
}

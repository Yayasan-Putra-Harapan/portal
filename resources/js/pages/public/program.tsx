import type { MdmEkstrakurikuler } from '@/types/mdm';
import type { PortalProgramDetail } from '@/types/portal';
import { groupEkstrakurikuler } from '@/types/mdm';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { useRef, useState } from 'react';
import { PortalMotif } from '@/components/portal/portal-motif';
import { useReveal } from '@/lib/gsap';
import { units as unitsPage } from '@/routes/public';

type Props = {
    ekstrakurikuler?: MdmEkstrakurikuler[];
    programs?: PortalProgramDetail[];
};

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

            {/* HERO — ringkasan program dan jumlah kegiatan */}
            <section className="relative isolate overflow-hidden bg-forest-deep text-bone">
                <img
                    src="/images/portal/tekstur-abstrak.png"
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    className="pointer-events-none absolute inset-0 -z-20 size-full object-cover opacity-45"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 -z-10 bg-forest-deep/70"
                />
                <PortalMotif
                    variant="star"
                    className="-z-10 text-brass/[0.06]"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-[55%] -left-[25%] -z-10 aspect-square w-[70vw] rounded-full border border-bone/10"
                >
                    <div className="absolute inset-[18%] rounded-full border border-brass/15" />
                </div>

                <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:py-24 lg:grid-cols-[1.12fr_0.88fr] lg:items-end">
                    <div data-reveal>
                        <p className="font-display text-lg text-brass md:text-xl">
                            Program yayasan
                        </p>
                        <h1 className="mt-4 max-w-2xl font-display text-[clamp(2.5rem,5.6vw,4.6rem)] leading-[0.98] tracking-tight">
                            Program yang dirawat lintas jenjang.
                        </h1>
                        <p className="mt-6 max-w-xl text-base leading-relaxed text-bone/75 md:text-lg">
                            Sebagian program dimulai sejak TPA, PG, dan TK lalu
                            berlanjut sampai SMA. Sebagian lain baru relevan
                            ketika anak masuk asrama. Semuanya bertujuan sama:
                            pembiasaan yang bertahan.
                        </p>

                        {programs.length > 0 && (
                            <nav
                                aria-label="Daftar program"
                                className="mt-8 flex flex-wrap gap-2"
                            >
                                {programs.map((program) => (
                                    <a
                                        key={program.slug}
                                        href={`#${program.slug}`}
                                        className="rounded-full border border-bone/20 bg-bone/5 px-3.5 py-1.5 text-sm text-bone/80 transition-colors hover:border-brass hover:bg-brass hover:text-ink"
                                    >
                                        {program.title}
                                    </a>
                                ))}
                            </nav>
                        )}
                    </div>

                    <dl
                        data-reveal
                        className="grid grid-cols-2 gap-4 rounded-[2rem] border border-brass/25 bg-forest-deep/75 p-6 backdrop-blur-sm md:p-8"
                    >
                        <div>
                            <dt className="text-sm text-bone/65">
                                Program dirawat
                            </dt>
                            <dd className="mt-2 font-display text-5xl leading-none text-brass md:text-6xl">
                                {programs.length}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-sm text-bone/65">
                                Kegiatan aktif
                            </dt>
                            <dd className="mt-2 font-display text-5xl leading-none text-brass md:text-6xl">
                                {ekstrakurikuler.length}
                            </dd>
                        </div>
                    </dl>
                </div>
            </section>

            {/* PROGRAM — kartu editorial per program */}
            <section className="relative isolate overflow-hidden bg-bone">
                <PortalMotif
                    variant="dots"
                    className="-z-10 text-forest/[0.06]"
                />
                <div className="mx-auto max-w-6xl px-5 py-16 md:py-24">
                    {programs.length === 0 ? (
                        <p className="text-sm text-ink/60">
                            Belum ada program yang ditampilkan.
                        </p>
                    ) : (
                        <div className="space-y-6 md:space-y-8">
                            {programs.map((program, index) => (
                                <article
                                    key={program.slug}
                                    id={program.slug}
                                    data-reveal
                                    className={
                                        'grid scroll-mt-24 gap-6 rounded-[2.5rem] border border-line/80 p-6 md:p-10 lg:grid-cols-[0.82fr_1.18fr] lg:gap-12 ' +
                                        (index % 2 === 0
                                            ? 'bg-paper'
                                            : 'bg-sand/45')
                                    }
                                >
                                    <div>
                                        <span
                                            aria-hidden="true"
                                            className="ring-bullet"
                                        />
                                        <h2 className="mt-4 font-display text-3xl leading-tight tracking-tight md:text-4xl">
                                            {program.title}
                                        </h2>
                                        {program.unit && (
                                            <p className="mt-3 inline-flex rounded-full border border-forest/15 bg-bone px-3 py-1 text-xs font-medium text-forest">
                                                {program.unit}
                                            </p>
                                        )}
                                        {program.summary && (
                                            <p className="mt-4 text-sm leading-relaxed text-ink/60 md:text-base">
                                                {program.summary}
                                            </p>
                                        )}
                                    </div>

                                    <div
                                        className="prose-portal"
                                        dangerouslySetInnerHTML={{
                                            __html: program.body_html,
                                        }}
                                    />
                                </article>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            {ekstrakurikuler.length > 0 && (
                <section
                    id="ekstrakurikuler"
                    className="relative isolate scroll-mt-24 overflow-hidden bg-sand/70"
                >
                    <PortalMotif
                        variant="grid"
                        className="-z-10 text-forest/[0.08]"
                    />
                    <div className="mx-auto max-w-6xl px-5 py-16 md:py-24">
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
                                                'rounded-full border px-4 py-2 text-sm transition-colors ' +
                                                (active
                                                    ? 'border-forest bg-forest text-bone'
                                                    : 'border-line bg-bone/80 text-ink/75 hover:bg-bone hover:text-ink')
                                            }
                                        >
                                            {filter.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="mt-10 space-y-5">
                            {groups.map((group) => (
                                <div
                                    key={group.key}
                                    data-reveal
                                    className="rounded-[2rem] border border-line/80 bg-bone p-6 md:p-8"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <h3 className="text-sm font-medium tracking-wide text-forest uppercase">
                                            {group.label}
                                        </h3>
                                        <span className="text-xs text-ink/45">
                                            {group.items.length} kegiatan
                                        </span>
                                    </div>
                                    <ul className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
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

            <section className="relative isolate overflow-hidden bg-forest-deep text-bone">
                <PortalMotif
                    variant="star"
                    className="-z-10 text-brass/[0.07]"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-[70%] -right-[22%] -z-10 aspect-square w-[75vw] rounded-full border border-brass/15"
                >
                    <div className="absolute inset-[20%] rounded-full border border-brass/10" />
                </div>

                <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-5 py-16 md:flex-row md:items-end md:py-20">
                    <div data-reveal>
                        <h2 className="max-w-xl font-display text-3xl leading-tight tracking-tight md:text-5xl">
                            Lihat program di tiap jenjang.
                        </h2>
                        <p className="mt-4 max-w-lg text-sm leading-relaxed text-bone/70 md:text-base">
                            Setiap unit menjalankan program bersama dengan
                            penekanan dan pendampingan sesuai usia siswa.
                        </p>
                    </div>
                    <div data-reveal className="flex flex-wrap gap-3">
                        <Link
                            href={unitsPage()}
                            className="inline-flex items-center gap-2 rounded-full border border-bone/25 px-5 py-3 text-sm transition-colors hover:border-bone hover:bg-bone hover:text-forest"
                        >
                            Unit pendidikan
                        </Link>
                        <a
                            href={contact.ppdb_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 rounded-full bg-brass px-5 py-3 text-sm font-medium text-ink transition-colors hover:bg-bone"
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

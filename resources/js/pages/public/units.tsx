import type { MdmBangunan, MdmFacilities, MdmUnit } from '@/types/mdm';
import { Head, usePage } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useRef } from 'react';
import { PortalMotif } from '@/components/portal/portal-motif';
import { useReveal } from '@/lib/gsap';

type Props = {
    mdmUnits?: MdmUnit[];
    facilities?: MdmFacilities | null;
    buildings?: MdmBangunan[];
};

/** Match a portal unit to its MDM record by level code (e.g. SMP Boarding → SMP_BOARDING). */
function findMdmUnit(
    mdmUnits: MdmUnit[],
    level: string,
    slug: string,
): MdmUnit | undefined {
    const code = level.trim().replace(/\s+/g, '_').toUpperCase();
    const slugCode = slug.replace(/-/g, '_').toUpperCase();

    return (
        mdmUnits.find((unit) => unit.kode === code) ??
        mdmUnits.find((unit) => unit.kode === slugCode)
    );
}

export default function PublicUnits({
    mdmUnits = [],
    facilities = null,
    buildings = [],
}: Props) {
    const { portalUnits: units, contact } = usePage().props;
    const scope = useRef<HTMLDivElement>(null);

    useReveal(scope);

    return (
        <div ref={scope}>
            <Head title="Unit Pendidikan">
                <meta
                    name="description"
                    content="Unit pendidikan Putra Harapan Purwokerto: TPA, PG, TK, SD, SMP, SMP Boarding, SMA, dan SMA Boarding School. Usia, program, alamat, dan kontak setiap jenjang."
                />
            </Head>

            {/* HERO — galeri tiga unit dan tautan cepat jenjang */}
            <section className="relative isolate overflow-hidden bg-forest-deep text-bone">
                <PortalMotif
                    variant="star"
                    className="-z-10 text-brass/[0.07]"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 -right-[60%] -z-10 aspect-square w-[130vw] -translate-y-1/2 rounded-full border border-brass/15 sm:-right-[38%] sm:w-[95vw] lg:-right-[12%] lg:w-[52vw]"
                >
                    <div className="absolute inset-[14%] rounded-full border border-brass/20" />
                    <div className="absolute inset-[32%] rounded-full border border-dashed border-brass/35" />
                    <div className="absolute inset-[48%] rounded-full bg-brass/10" />
                </div>

                <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 md:py-24 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12">
                    <div data-reveal>
                        <p className="font-display text-lg text-brass md:text-xl">
                            Jenjang pendidikan
                        </p>
                        <h1 className="mt-4 max-w-2xl font-display text-[clamp(2.5rem,5.6vw,4.6rem)] leading-[0.98] tracking-tight">
                            Delapan unit, satu lingkaran pembinaan.
                        </h1>
                        <p className="mt-6 max-w-xl text-base leading-relaxed text-bone/75 md:text-lg">
                            Usia dan ritmenya berbeda, arah pembinaannya sama.
                            Kenali setiap jenjang sebelum memilih.
                        </p>

                        <nav
                            aria-label="Langsung ke jenjang"
                            className="mt-8 flex flex-wrap gap-2"
                        >
                            {units.map((unit) => (
                                <a
                                    key={unit.slug}
                                    href={`#${unit.slug}`}
                                    className="rounded-full border border-bone/20 bg-bone/5 px-4 py-2 text-sm text-bone/80 transition-colors hover:border-brass hover:bg-brass hover:text-ink"
                                >
                                    {unit.level}
                                </a>
                            ))}
                        </nav>
                    </div>

                    <div
                        data-reveal
                        className="relative mx-auto grid w-full max-w-md grid-cols-3 items-end gap-3"
                    >
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-4 bottom-4 -z-10 aspect-square rounded-[3rem] border border-brass/20"
                        />
                        {units.slice(0, 3).map((unit, index) => (
                            <figure
                                key={unit.slug}
                                className={index === 1 ? 'translate-y-5' : ''}
                            >
                                <div className="overflow-hidden rounded-t-[999px] rounded-b-2xl border border-brass/25 bg-sand/20">
                                    <img
                                        src={unit.photo}
                                        alt={unit.photoAlt ?? ''}
                                        loading="lazy"
                                        className="aspect-[3/4] w-full object-cover"
                                    />
                                </div>
                            </figure>
                        ))}
                    </div>
                </div>
            </section>

            {units.map((unit, index) => {
                const mdmUnit = findMdmUnit(mdmUnits, unit.level, unit.slug);

                const name = mdmUnit?.nama || unit.name;
                const address = mdmUnit?.alamat || unit.address || null;
                const phone = mdmUnit?.telepon || unit.phone || null;
                const email = mdmUnit?.email || unit.email || null;
                const headmaster = mdmUnit?.kepala_sekolah ?? null;
                const useArch = index % 2 === 0;

                return (
                    <section
                        key={unit.slug}
                        id={unit.slug}
                        className={
                            'relative isolate scroll-mt-24 overflow-hidden ' +
                            (index % 2 === 1 ? 'bg-paper' : 'bg-bone')
                        }
                    >
                        <PortalMotif
                            variant="dots"
                            className="-z-10 text-forest/[0.05]"
                        />

                        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:py-24 lg:grid-cols-2 lg:items-center lg:gap-16">
                            <figure
                                data-reveal
                                className={
                                    'relative ' +
                                    (index % 2 === 1 ? 'lg:order-2' : '')
                                }
                            >
                                <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute -right-4 -bottom-4 -z-10 size-32 rounded-full border border-brass/55 sm:size-44"
                                />
                                <div
                                    className={
                                        'overflow-hidden border border-line bg-sand ' +
                                        (useArch
                                            ? 'rounded-t-[999px] rounded-b-[2.5rem]'
                                            : 'rounded-[2.5rem]')
                                    }
                                >
                                    <img
                                        src={unit.photo}
                                        alt={unit.photoAlt ?? ''}
                                        loading="lazy"
                                        className="aspect-[4/3] w-full object-cover"
                                    />
                                </div>
                                <figcaption className="mt-4 max-w-md text-sm leading-relaxed text-ink/55">
                                    {unit.caption}
                                </figcaption>
                            </figure>

                            <div data-reveal>
                                <span className="inline-flex items-center gap-2 rounded-full border border-forest/15 bg-sand/60 px-3 py-1 text-xs font-medium tracking-wide text-forest">
                                    <span
                                        aria-hidden="true"
                                        className="ring-bullet"
                                    />
                                    {unit.level}
                                </span>
                                <h2 className="mt-4 font-display text-3xl leading-tight tracking-tight md:text-5xl">
                                    {name}
                                </h2>
                                <p className="mt-3 text-sm text-moss md:text-base">
                                    {unit.ages} · {unit.tagline}
                                </p>
                                <p className="mt-5 text-base leading-relaxed text-ink/75">
                                    {unit.description}
                                </p>

                                <h3 className="mt-8 text-sm font-medium text-ink">
                                    Program khas
                                </h3>
                                <ul className="mt-3 flex flex-wrap gap-2 text-sm text-ink/75">
                                    {unit.programs.map((program) => (
                                        <li
                                            key={program}
                                            className="inline-flex items-center gap-2 rounded-full border border-line bg-bone/70 px-3 py-1.5"
                                        >
                                            <span
                                                aria-hidden="true"
                                                className="ring-bullet"
                                            />
                                            {program}
                                        </li>
                                    ))}
                                </ul>

                                <dl className="mt-8 grid gap-4 rounded-2xl border border-line/80 bg-bone/70 p-5 text-sm sm:grid-cols-2">
                                    {headmaster && (
                                        <div className="sm:col-span-2">
                                            <dt className="text-ink/50">
                                                Kepala sekolah
                                            </dt>
                                            <dd className="mt-0.5 text-ink/80">
                                                {headmaster}
                                            </dd>
                                        </div>
                                    )}
                                    {address && (
                                        <div>
                                            <dt className="text-ink/50">
                                                Alamat
                                            </dt>
                                            <dd className="mt-0.5 leading-relaxed text-ink/80">
                                                {address}
                                            </dd>
                                        </div>
                                    )}
                                    {phone && (
                                        <div>
                                            <dt className="text-ink/50">
                                                Telepon
                                            </dt>
                                            <dd className="mt-0.5 text-ink/80">
                                                <a
                                                    href={`tel:${phone.replace(/\D/g, '')}`}
                                                    className="transition-colors hover:text-forest"
                                                >
                                                    {phone}
                                                </a>
                                            </dd>
                                        </div>
                                    )}
                                    {email && (
                                        <div className="sm:col-span-2">
                                            <dt className="text-ink/50">
                                                Email
                                            </dt>
                                            <dd className="mt-0.5 break-all text-ink/80">
                                                <a
                                                    href={`mailto:${email}`}
                                                    className="transition-colors hover:text-forest"
                                                >
                                                    {email}
                                                </a>
                                            </dd>
                                        </div>
                                    )}
                                </dl>

                                <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
                                    {unit.website && (
                                        <a
                                            href={unit.website}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-1.5 font-medium text-forest underline decoration-brass underline-offset-4 transition-colors hover:text-moss"
                                        >
                                            Kunjungi situs {unit.level}
                                            <ArrowUpRight
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                        </a>
                                    )}
                                    <a
                                        href={contact.ppdb_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-ink/60 transition-colors hover:text-ink"
                                    >
                                        Daftar PPDB
                                    </a>
                                </div>
                            </div>
                        </div>
                    </section>
                );
            })}

            {buildings.length > 0 && (
                <section
                    id="fasilitas"
                    className="relative isolate scroll-mt-24 overflow-hidden bg-sand/70"
                >
                    <PortalMotif
                        variant="grid"
                        className="-z-10 text-forest/[0.08]"
                    />
                    <div className="mx-auto max-w-6xl px-5 py-16 md:py-24">
                        <div data-reveal className="max-w-2xl">
                            <h2 className="font-display text-3xl leading-tight tracking-tight md:text-5xl">
                                Sarana yang menopang kegiatan harian.
                            </h2>
                            <p className="mt-4 text-sm leading-relaxed text-ink/65 md:text-base">
                                {facilities
                                    ? `${facilities.bangunan} gedung dengan ${facilities.ruang} ruang, termasuk ${facilities.laboratorium} laboratorium dan ${facilities.kelas} ruang kelas.`
                                    : `${buildings.length} gedung menopang kegiatan belajar dan asrama.`}
                            </p>
                        </div>

                        {facilities && (
                            <dl className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-4">
                                {[
                                    ['Gedung', facilities.bangunan],
                                    ['Ruang', facilities.ruang],
                                    ['Luas lahan (m²)', facilities.luas],
                                    ['Laboratorium', facilities.laboratorium],
                                ].map(([label, value]) => (
                                    <div
                                        key={String(label)}
                                        data-reveal
                                        className="rounded-2xl border border-line/80 bg-bone p-5 md:p-6"
                                    >
                                        <dt className="text-sm text-ink/60">
                                            {String(label)}
                                        </dt>
                                        <dd className="mt-3 font-display text-4xl leading-none text-forest md:text-5xl">
                                            {Number(value).toLocaleString(
                                                'id-ID',
                                            )}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        )}

                        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
                            {buildings.map((building) => (
                                <li
                                    key={building.id}
                                    data-reveal
                                    className="rounded-2xl border border-line/80 bg-bone p-5"
                                >
                                    <span className="flex items-center gap-3 text-base text-ink">
                                        <span
                                            aria-hidden="true"
                                            className="ring-bullet shrink-0"
                                        />
                                        {building.nama}
                                    </span>
                                    <span className="mt-2 block pl-5 text-sm text-ink/55">
                                        {building.lantai} lantai
                                        {building.luas
                                            ? ` · ${building.luas.toLocaleString('id-ID')} m²`
                                            : ''}
                                        {building.total_ruang > 0
                                            ? ` · ${building.total_ruang} ruang`
                                            : ''}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>
            )}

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
                    className="-z-10 text-brass/[0.07]"
                />

                <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-5 py-16 md:flex-row md:items-end md:py-20">
                    <div data-reveal>
                        <h2 className="max-w-xl font-display text-3xl leading-tight tracking-tight md:text-5xl">
                            Masih ragu memilih jenjang?
                        </h2>
                        <p className="mt-4 max-w-lg text-sm leading-relaxed text-bone/70 md:text-base">
                            Panitia PPDB bisa membantu mencocokkan usia,
                            kebutuhan, dan jarak tempuh dengan unit yang sesuai.
                        </p>
                    </div>
                    <div data-reveal className="flex flex-wrap gap-3">
                        <a
                            href={`tel:${contact.ppdb_phone.replace(/\D/g, '')}`}
                            className="inline-flex items-center gap-2 rounded-full border border-bone/25 px-5 py-3 text-sm transition-colors hover:border-bone hover:bg-bone hover:text-forest"
                        >
                            {contact.ppdb_phone}
                        </a>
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

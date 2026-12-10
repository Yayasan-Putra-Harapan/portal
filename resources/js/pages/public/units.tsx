import type { MdmBangunan, MdmFacilities, MdmUnit } from '@/types/mdm';
import { Head } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useRef } from 'react';
import { PageHero } from '@/components/portal/page-hero';
import { ppdbUrl, units, yayasan } from '@/data/portal';
import { useReveal } from '@/lib/gsap';

type Props = {
    mdmUnits?: MdmUnit[];
    facilities?: MdmFacilities | null;
    buildings?: MdmBangunan[];
};

/** Match a static portal unit to its MDM record by level code. */
function findMdmUnit(mdmUnits: MdmUnit[], level: string): MdmUnit | undefined {
    const map: Record<string, string[]> = {
        PAUD: ['PG', 'TK'],
        SD: ['SD'],
        SMP: ['SMP'],
        SMA: ['SMA'],
    };

    return mdmUnits.find((unit) => map[level]?.includes(unit.kode));
}

export default function PublicUnits({
    mdmUnits = [],
    facilities = null,
    buildings = [],
}: Props) {
    const scope = useRef<HTMLDivElement>(null);

    useReveal(scope);

    return (
        <div ref={scope}>
            <Head title="Unit Pendidikan">
                <meta
                    name="description"
                    content="PAUD, SD, SMP, dan SMA Boarding School Putra Harapan Purwokerto: usia, program, alamat, dan kontak setiap jenjang."
                />
            </Head>

            <PageHero
                title="Empat sekolah, satu lingkaran pembinaan."
                lead="Usia dan ritmenya berbeda, arah pembinaannya sama. Kenali setiap jenjang sebelum memilih."
            >
                <nav
                    aria-label="Langsung ke jenjang"
                    className="flex flex-wrap gap-2"
                >
                    {units.map((unit) => (
                        <a
                            key={unit.slug}
                            href={`#${unit.slug}`}
                            className="bg-sand/70 px-4 py-2 text-sm text-ink/75 transition-colors hover:bg-sand hover:text-ink"
                        >
                            {unit.level}
                        </a>
                    ))}
                </nav>
            </PageHero>

            {units.map((unit, index) => {
                const mdmUnit = findMdmUnit(mdmUnits, unit.level);

                const address = unit.address || mdmUnit?.alamat || null;
                const phone = unit.phone || mdmUnit?.telepon || null;
                const email = unit.email || mdmUnit?.email || null;
                const headmaster = mdmUnit?.kepala_sekolah ?? null;

                return (
                    <section
                        key={unit.slug}
                        id={unit.slug}
                        className={
                            'scroll-mt-24 ' +
                            (index % 2 === 1 ? 'bg-paper' : 'bg-bone')
                        }
                    >
                        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:py-24 lg:grid-cols-2 lg:items-center lg:gap-16">
                            <figure
                                data-reveal
                                className={
                                    index % 2 === 1 ? 'lg:order-2' : undefined
                                }
                            >
                                <img
                                    src={unit.photo}
                                    alt={unit.photoAlt}
                                    loading="lazy"
                                    className="aspect-[4/3] w-full rounded-[2rem] object-cover"
                                />
                                <figcaption className="mt-3 text-sm text-ink/55">
                                    {unit.caption}
                                </figcaption>
                            </figure>

                            <div data-reveal>
                                <h2 className="font-display text-3xl leading-tight tracking-tight md:text-5xl">
                                    {unit.name}
                                </h2>
                                <p className="mt-3 text-sm text-moss">
                                    {unit.ages} · {unit.tagline}
                                </p>
                                <p className="mt-5 text-base leading-relaxed text-ink/75">
                                    {unit.description}
                                </p>

                                <h3 className="mt-8 text-sm font-medium text-ink">
                                    Program khas
                                </h3>
                                <ul className="mt-3 grid gap-2 text-sm text-ink/75 sm:grid-cols-2">
                                    {unit.programs.map((program) => (
                                        <li
                                            key={program}
                                            className="flex gap-2"
                                        >
                                            <span
                                                aria-hidden="true"
                                                className="ring-bullet mt-2"
                                            />
                                            {program}
                                        </li>
                                    ))}
                                </ul>

                                <dl className="mt-8 grid gap-4 text-sm sm:grid-cols-2">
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
                                    <a
                                        href={ppdbUrl}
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
                <section id="fasilitas" className="scroll-mt-24 bg-paper">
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
                            <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
                                {[
                                    ['Gedung', facilities.bangunan],
                                    ['Ruang', facilities.ruang],
                                    ['Luas lahan (m²)', facilities.luas],
                                    ['Laboratorium', facilities.laboratorium],
                                ].map(([label, value]) => (
                                    <div key={String(label)} data-reveal>
                                        <dt className="sr-only">
                                            {String(label)}
                                        </dt>
                                        <dd>
                                            <span className="block font-display text-4xl leading-none text-forest md:text-5xl">
                                                {Number(value).toLocaleString(
                                                    'id-ID',
                                                )}
                                            </span>
                                            <span className="mt-3 block text-sm text-ink/60">
                                                {String(label)}
                                            </span>
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        )}

                        <ul className="mt-14 grid gap-x-10 gap-y-8 sm:grid-cols-2">
                            {buildings.map((building) => (
                                <li
                                    key={building.id}
                                    data-reveal
                                    className="flex flex-col gap-1"
                                >
                                    <span className="text-base text-ink">
                                        {building.nama}
                                    </span>
                                    <span className="text-sm text-ink/55">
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

            <section className="bg-forest-deep text-bone">
                <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-5 py-16 md:flex-row md:items-end md:py-20">
                    <div>
                        <h2 className="max-w-xl font-display text-3xl leading-tight tracking-tight md:text-5xl">
                            Masih ragu memilih jenjang?
                        </h2>
                        <p className="mt-4 max-w-lg text-sm leading-relaxed text-bone/70 md:text-base">
                            Panitia PPDB bisa membantu mencocokkan usia,
                            kebutuhan, dan jarak tempuh dengan unit yang sesuai.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <a
                            href={`tel:${yayasan.ppdbPhone.replace(/\D/g, '')}`}
                            className="inline-flex items-center gap-2 border border-bone/25 px-5 py-3 text-sm transition-colors hover:border-bone hover:bg-bone hover:text-forest"
                        >
                            {yayasan.ppdbPhone}
                        </a>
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

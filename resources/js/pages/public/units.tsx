import type { MdmBangunan, MdmFacilities, MdmUnit } from '@/types/mdm';
import { Head, usePage } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useRef } from 'react';
import { PageHero } from '@/components/portal/page-hero';
import { UnitTileWall } from '@/components/portal/unit-tile-wall';
import { CtaBand, MoreLink } from '@/components/portal/portal-blocks';
import {
    buttonDark,
    buttonOutline,
    container,
    heading,
    textLink,
} from '@/lib/portal-ui';
import { unitTone } from '@/lib/unit-tone';
import { cn } from '@/lib/utils';
import { useReveal } from '@/lib/gsap';
import { program as programPage } from '@/routes/public';

type Props = {
    mdmUnits?: MdmUnit[];
    facilities?: MdmFacilities | null;
    buildings?: MdmBangunan[];
};

/** Match a portal unit to its MDM record by level code (e.g. SMP). */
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
                    content="Unit pendidikan Putra Harapan Purwokerto: TPA, PG, TK, SD, SMP, dan SMA, dengan pilihan boarding di SMP dan SMA. Usia, program, alamat, dan kontak setiap jenjang."
                />
            </Head>

            <PageHero
                title="Enam jenjang, satu arah."
                lead="Usia dan ritmenya berbeda, arah pembinaannya sama. Kenali setiap jenjang sebelum memilih."
                art={<UnitTileWall units={units} />}
            >
                <a
                    href={contact.ppdb_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonDark}
                >
                    Daftar PPDB
                    <ArrowRight className="size-4" aria-hidden="true" />
                </a>
            </PageHero>

            <div className={cn(container, 'space-y-5 py-16 md:py-24')}>
                {units.map((unit, index) => {
                    const mdmUnit = findMdmUnit(
                        mdmUnits,
                        unit.level,
                        unit.slug,
                    );
                    const name = mdmUnit?.nama || unit.name;
                    const address = mdmUnit?.alamat || unit.address || null;
                    const phone = mdmUnit?.telepon || unit.phone || null;
                    const email = mdmUnit?.email || unit.email || null;
                    const headmaster = mdmUnit?.kepala_sekolah ?? null;

                    return (
                        <section
                            key={unit.slug}
                            id={unit.slug}
                            className={cn(
                                'grid scroll-mt-24 overflow-hidden rounded-3xl lg:grid-cols-2',
                                unitTone(unit.slug),
                                unit.slug === 'sma' &&
                                    'ring-2 ring-nila ring-inset',
                            )}
                        >
                            <figure
                                className={cn(
                                    'relative min-h-[16rem] sm:min-h-[24rem]',
                                    index % 2 === 1 && 'lg:order-2',
                                )}
                            >
                                <img
                                    src={unit.photo}
                                    alt={unit.photoAlt ?? ''}
                                    loading="lazy"
                                    className="absolute inset-0 size-full object-cover"
                                />
                                {unit.caption && (
                                    <figcaption className="absolute bottom-0 left-0 max-w-[90%] rounded-tr-xl bg-nila px-4 py-2.5 text-sm text-white">
                                        {unit.caption}
                                    </figcaption>
                                )}
                            </figure>

                            <div className="p-6 sm:p-9 lg:p-12">
                                <p className="text-base font-semibold">
                                    {unit.level}, {unit.ages}
                                </p>
                                <h2 className="mt-2 font-kufi text-3xl leading-[1.12] font-bold tracking-tight md:text-[2.6rem]">
                                    {name}
                                </h2>
                                <p className="mt-4 text-lg font-semibold">
                                    {unit.tagline}
                                </p>
                                <p className="mt-3 text-base leading-relaxed md:text-lg">
                                    {unit.description}
                                </p>

                                <h3 className="mt-8 font-kufi text-lg font-bold">
                                    Program khas
                                </h3>
                                <ul className="mt-3 grid gap-x-6 gap-y-2 text-base leading-snug sm:grid-cols-2">
                                    {unit.programs.map((program) => (
                                        <li
                                            key={program}
                                            className="flex gap-3"
                                        >
                                            <span
                                                aria-hidden="true"
                                                className="khatam mt-1 size-3.5 shrink-0 bg-current"
                                            />
                                            {program}
                                        </li>
                                    ))}
                                </ul>

                                {(headmaster || address || phone || email) && (
                                    <dl className="mt-8 grid gap-5 border-t-2 border-current pt-6 text-base sm:grid-cols-2">
                                        {headmaster && (
                                            <UnitFact label="Kepala sekolah">
                                                {headmaster}
                                            </UnitFact>
                                        )}
                                        {address && (
                                            <UnitFact label="Alamat">
                                                {address}
                                            </UnitFact>
                                        )}
                                        {phone && (
                                            <UnitFact label="Telepon">
                                                <a
                                                    href={`tel:${phone.replace(/\D/g, '')}`}
                                                    className="underline-offset-4 hover:underline"
                                                >
                                                    {phone}
                                                </a>
                                            </UnitFact>
                                        )}
                                        {email && (
                                            <UnitFact label="Email" wide>
                                                <a
                                                    href={`mailto:${email}`}
                                                    className="break-all underline-offset-4 hover:underline"
                                                >
                                                    {email}
                                                </a>
                                            </UnitFact>
                                        )}
                                    </dl>
                                )}

                                <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3 text-base font-semibold">
                                    <a
                                        href={contact.ppdb_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={buttonOutline}
                                    >
                                        Daftar PPDB
                                    </a>
                                    {unit.website && (
                                        <a
                                            href={unit.website}
                                            target="_blank"
                                            rel="noreferrer"
                                            className={cn(
                                                'inline-flex items-center gap-1.5 py-1',
                                                textLink,
                                                'decoration-current',
                                            )}
                                        >
                                            Kunjungi situs {unit.level}
                                            <ArrowUpRight
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                        </a>
                                    )}
                                </div>
                            </div>
                        </section>
                    );
                })}
            </div>

            <section
                id="boarding"
                className={cn(container, 'scroll-mt-24 pb-20 md:pb-28')}
            >
                <div className="grid items-center gap-10 border-t-2 border-nila pt-12 md:pt-16 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
                    <div>
                        <h2 className={heading}>
                            SMP dan SMA juga membuka boarding.
                        </h2>
                        <p className="mt-5 max-w-xl text-lg leading-relaxed">
                            Boarding bukan unit tersendiri. Siswa tetap
                            terdaftar di SMP atau SMA Putra Harapan, lalu
                            tinggal di asrama dengan pendamping yang mengatur
                            waktu belajar, ibadah, dan istirahat.
                        </p>
                        <div className="mt-7">
                            <MoreLink
                                href={`${programPage().url}#boarding-school`}
                            >
                                Baca program boarding
                            </MoreLink>
                        </div>
                    </div>
                    <img
                        src="/images/portal/sma-1.jpg"
                        alt="Siswa boarding SMA Putra Harapan mengikuti Khotmil Qur’an"
                        loading="lazy"
                        className="aspect-[16/10] w-full rounded-2xl object-cover"
                    />
                </div>
            </section>

            {buildings.length > 0 && (
                <section id="fasilitas" className="scroll-mt-20 bg-awan">
                    <div
                        className={cn(
                            container,
                            'grid gap-12 py-20 md:py-28 lg:grid-cols-[1fr_1.2fr] lg:gap-20',
                        )}
                    >
                        <div className="lg:sticky lg:top-28 lg:self-start">
                            <h2 className={heading}>
                                Sarana yang menopang kegiatan harian.
                            </h2>
                            <p className="mt-5 max-w-lg text-lg leading-relaxed">
                                {facilities
                                    ? `${facilities.bangunan} gedung dengan ${facilities.ruang} ruang, termasuk ${facilities.laboratorium} laboratorium dan ${facilities.kelas} ruang kelas.`
                                    : `${buildings.length} gedung menopang kegiatan belajar dan asrama.`}
                            </p>
                        </div>
                        <ul className="border-t-2 border-nila">
                            {buildings.map((building) => (
                                <li
                                    key={building.id}
                                    className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-nila/20 py-5"
                                >
                                    <span className="font-kufi text-lg leading-snug font-bold">
                                        {building.nama}
                                    </span>
                                    <span className="text-base text-nila/85">
                                        {[
                                            `${building.lantai} lantai`,
                                            building.luas &&
                                                `${building.luas.toLocaleString('id-ID')} m²`,
                                            building.total_ruang > 0 &&
                                                `${building.total_ruang} ruang`,
                                        ]
                                            .filter(Boolean)
                                            .join(', ')}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>
            )}

            <CtaBand
                title="Masih ragu memilih jenjang?"
                lead="Panitia PPDB bisa membantu mencocokkan usia, kebutuhan, dan jarak tempuh dengan unit yang sesuai."
            >
                <a
                    href={contact.ppdb_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonDark}
                >
                    Daftar PPDB
                    <ArrowRight className="size-4" aria-hidden="true" />
                </a>
                <a
                    href={`tel:${contact.ppdb_phone.replace(/\D/g, '')}`}
                    className={buttonOutline}
                >
                    {contact.ppdb_phone}
                </a>
            </CtaBand>
        </div>
    );
}

function UnitFact({
    label,
    wide = false,
    children,
}: {
    label: string;
    wide?: boolean;
    children: React.ReactNode;
}) {
    return (
        <div className={wide ? 'sm:col-span-2' : undefined}>
            <dt className="text-[15px]">{label}</dt>
            <dd className="mt-0.5 leading-relaxed font-semibold">{children}</dd>
        </div>
    );
}

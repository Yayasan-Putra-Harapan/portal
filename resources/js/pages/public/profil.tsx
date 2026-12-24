import { Link, usePage } from '@inertiajs/react';
import { PortalImage } from '@/components/portal/portal-image';
import { ArrowRight } from 'lucide-react';
import { useRef } from 'react';
import { useReveal } from '@/lib/gsap';
import { PageHero } from '@/components/portal/page-hero';
import { PhotoTileWall } from '@/components/portal/tile-wall';
import { CtaBand } from '@/components/portal/portal-blocks';
import {
    buttonAccent,
    buttonDark,
    buttonOutline,
    container,
    heading,
} from '@/lib/portal-ui';
import { unitTone } from '@/lib/unit-tone';
import { cn } from '@/lib/utils';
import { units as unitsPage } from '@/routes/public';

type ProfileContent = {
    heading: string;
    intro_paragraphs: string[];
    vision: string;
    missions: string[];
    values: { title: string; description: string }[];
    board_members: { name: string; role: string }[];
    facilities_intro: string | null;
    facilities: string[];
};

/** Initials for a board member, skipping common honorifics. */
function monogram(name: string): string {
    const cleaned = name.replace(
        /^(?:(?:KH|Hj|H|Ust|Drs|Dr|Dra|Prof|Ir)\b\.?\s*)+/i,
        '',
    );
    const parts = cleaned
        .replace(/[^\p{L}\s]/gu, ' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean);

    return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase();
}

/** Tile colours for the values, repeated in order. */
const valueTones = [
    'bg-laut text-white',
    'bg-kunyit text-nila',
    'bg-delima text-white',
    'bg-langit text-nila',
];

export default function PublicProfil({ profile }: { profile: ProfileContent }) {
    const { contact, portalUnits: units } = usePage().props;
    const scope = useRef<HTMLDivElement>(null);

    useReveal(scope);

    return (
        <div ref={scope}>
            <PageHero
                title={profile.heading}
                lead="Enam unit pendidikan dari TPA hingga SMA berjalan dalam satu arah pembinaan: iman, ilmu, amal, dan akhlak mulia."
                art={
                    <PhotoTileWall
                        src="/images/portal/sd-1.jpg"
                        alt="Haflah akhirussanah SD Terpadu Putra Harapan"
                        colors={{
                            'cross-0-0': null,
                            'cross-0-1': null,
                            'cross-0-2': null,
                            'cross-0-3': null,
                            'star-0-0': null,
                            'star-0-1': 'fill-kunyit',
                            'star-0-2': 'fill-langit',
                            'cross-1-0': null,
                            'cross-1-3': 'fill-kunyit-tua',
                            'star-2-0': 'fill-kunyit',
                            'cross-3-0': 'fill-langit',
                            'star-3-2': 'fill-delima',
                            'cross-4-3': 'fill-kunyit',
                        }}
                    />
                }
            >
                <div className="flex flex-wrap gap-3">
                    <Link href={unitsPage()} className={buttonAccent}>
                        Kenali unit pendidikan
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
                </div>
            </PageHero>

            {/* CERITA */}
            <section
                className={cn(
                    container,
                    'grid gap-12 py-20 md:py-28 lg:grid-cols-[1.25fr_1fr] lg:gap-20',
                )}
            >
                <div className="space-y-6">
                    {profile.intro_paragraphs.map((paragraph, index) => (
                        <p
                            key={index}
                            className={
                                index === 0
                                    ? 'text-xl leading-relaxed font-medium md:text-2xl md:leading-relaxed'
                                    : 'max-w-[42rem] text-lg leading-relaxed text-nila/85'
                            }
                        >
                            {paragraph}
                        </p>
                    ))}
                </div>
                <div className="grid grid-cols-2 gap-3 self-start lg:sticky lg:top-28">
                    <PortalImage
                        sizes="(min-width: 1024px) 40vw, 92vw"
                        src="/images/portal/smp-3.jpeg"
                        alt="Siswa SMP Putra Harapan belajar di FMIPA UNSOED"
                        loading="lazy"
                        className="col-span-2 aspect-[16/10] w-full rounded-2xl object-cover"
                    />
                    <PortalImage
                        sizes="(min-width: 1024px) 20vw, 46vw"
                        src="/images/portal/smp-4.jpeg"
                        alt="Siswa Putra Harapan mengikuti presentasi di kelas"
                        loading="lazy"
                        className="aspect-square w-full rounded-2xl object-cover"
                    />
                    <PortalImage
                        sizes="(min-width: 1024px) 48vw, 110vw"
                        src="/images/portal/sd-6.jpg"
                        alt="Siswa Putra Harapan menulis di kelas"
                        loading="lazy"
                        className="aspect-square w-full rounded-2xl object-cover"
                    />
                </div>
            </section>

            {/* VISI */}
            <section className="relative isolate overflow-hidden bg-nila text-white">
                <PortalImage
                    sizes="100vw"
                    src="/images/portal/tekstur-abstrak.png"
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 -z-10 size-full object-cover"
                />
                <div className="absolute inset-0 -z-10 bg-nila/60" />
                <div className={cn(container, 'py-24 md:py-36')}>
                    <h2 className="font-kufi text-2xl font-bold text-kunyit md:text-3xl">
                        Visi
                    </h2>
                    <p className="mt-6 max-w-5xl font-kufi text-[clamp(1.6rem,3.6vw,3rem)] leading-[1.3] font-bold text-balance">
                        {profile.vision}
                    </p>
                </div>
            </section>

            {/* MISI */}
            <section
                className={cn(
                    container,
                    'grid gap-10 py-20 md:py-28 lg:grid-cols-[0.6fr_1.4fr] lg:gap-20',
                )}
            >
                <h2
                    className={cn(heading, 'lg:sticky lg:top-28 lg:self-start')}
                >
                    Misi
                </h2>
                <ul className="border-t-2 border-nila">
                    {profile.missions.map((item, index) => (
                        <li
                            key={index}
                            className="grid grid-cols-[1.5rem_1fr] gap-5 border-b border-abu py-6"
                        >
                            <span
                                aria-hidden="true"
                                className="khatam mt-1 size-6 bg-laut"
                            />
                            <p className="text-lg leading-relaxed md:text-xl md:leading-relaxed">
                                {item}
                            </p>
                        </li>
                    ))}
                </ul>
            </section>

            {/* NILAI */}
            {profile.values.length > 0 && (
                <section className="bg-awan">
                    <div className={cn(container, 'py-20 md:py-28')}>
                        <h2 className={cn(heading, 'max-w-2xl')}>
                            Nilai yang dijaga setiap hari.
                        </h2>
                        <div className="mt-12 grid gap-4 sm:grid-cols-2">
                            {profile.values.map((value, index) => (
                                <article
                                    key={index}
                                    data-reveal
                                    className={cn(
                                        'relative isolate flex min-h-[15rem] flex-col justify-end overflow-hidden rounded-2xl p-7 md:p-9',
                                        valueTones[index % valueTones.length],
                                        index === profile.values.length - 1 &&
                                            index % 2 === 0 &&
                                            'sm:col-span-2',
                                    )}
                                >
                                    <span
                                        aria-hidden="true"
                                        className="khatam absolute -top-16 -right-16 -z-10 size-56 bg-current opacity-10"
                                    />
                                    <h3 className="font-kufi text-3xl leading-tight font-bold md:text-4xl">
                                        {value.title}
                                    </h3>
                                    <p className="mt-3 max-w-xl text-lg leading-relaxed">
                                        {value.description}
                                    </p>
                                </article>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* PENGURUS */}
            {profile.board_members.length > 0 && (
                <section
                    className={cn(
                        container,
                        'grid gap-12 py-20 md:py-28 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20',
                    )}
                >
                    <div className="lg:sticky lg:top-28 lg:self-start">
                        <h2 className={heading}>Pengurus yayasan.</h2>
                        <p className="mt-5 max-w-md text-lg leading-relaxed text-nila/85">
                            Pengurus bekerja bersama kepala sekolah dan komite
                            untuk menjaga arah pendidikan, sarana, serta
                            keberlanjutan lembaga.
                        </p>
                    </div>
                    <ul className="grid content-start border-t-2 border-nila sm:grid-cols-2 sm:gap-x-10">
                        {profile.board_members.map((person, index) => (
                            <li
                                key={index}
                                className="flex items-center gap-5 border-b border-abu py-5"
                            >
                                <span
                                    aria-hidden="true"
                                    className="khatam grid size-16 shrink-0 place-items-center bg-nila font-kufi text-base font-bold text-white"
                                >
                                    {monogram(person.name)}
                                </span>
                                <div className="min-w-0">
                                    <p className="font-kufi text-lg leading-snug font-bold">
                                        {person.name}
                                    </p>
                                    <p className="mt-1 text-base text-nila/80">
                                        {person.role}
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {/* FASILITAS */}
            {profile.facilities.length > 0 && (
                <section className="bg-nila text-white">
                    <div
                        className={cn(
                            container,
                            'grid gap-12 py-20 md:py-28 lg:grid-cols-[1fr_1.1fr] lg:gap-20',
                        )}
                    >
                        <div>
                            <h2 className={heading}>Fasilitas bersama.</h2>
                            {profile.facilities_intro && (
                                <p className="mt-5 max-w-lg text-lg leading-relaxed text-white/90">
                                    {profile.facilities_intro}
                                </p>
                            )}
                            <PortalImage
                                sizes="(min-width: 1024px) 45vw, 92vw"
                                src="/images/portal/smp-1.jpeg"
                                alt="Siswa Putra Harapan belajar dengan laptop di kelas"
                                loading="lazy"
                                className="mt-10 aspect-[16/10] w-full rounded-2xl object-cover"
                            />
                        </div>
                        <ul className="self-end border-t-2 border-white">
                            {profile.facilities.map((item, index) => (
                                <li
                                    key={index}
                                    className="flex items-start gap-4 border-b border-white/25 py-4 text-lg leading-relaxed"
                                >
                                    <span
                                        aria-hidden="true"
                                        className="khatam mt-1.5 size-4 shrink-0 bg-kunyit"
                                    />
                                    {item}
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>
            )}

            {/* UNIT */}
            <section className={cn(container, 'py-20 md:py-28')}>
                <h2 className={heading}>Unit pendidikan</h2>
                <ul className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-3">
                    {units.map((unit) => (
                        <li key={unit.slug}>
                            <Link
                                href={`${unitsPage().url}#${unit.slug}`}
                                className={cn(
                                    'flex h-full min-h-32 flex-col justify-between gap-4 rounded-2xl p-5 decoration-2 underline-offset-4 hover:underline',
                                    unitTone(unit.slug),
                                    unit.slug === 'sma' &&
                                        'ring-2 ring-nila ring-inset',
                                )}
                            >
                                <span className="font-kufi text-xl leading-tight font-bold">
                                    {unit.level}
                                </span>
                                <span className="text-[15px]">{unit.ages}</span>
                            </Link>
                        </li>
                    ))}
                </ul>
            </section>

            <CtaBand
                title="Ingin mengenal yayasan lebih dekat?"
                lead={`Kunjungi unit yang dituju atau hubungi panitia PPDB di ${contact.ppdb_phone.replace(/-/g, '\u2011')}.`}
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
                    Telepon panitia
                </a>
            </CtaBand>
        </div>
    );
}

import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useRef } from 'react';
import { useReveal } from '@/lib/gsap';
import { PortalMotif } from '@/components/portal/portal-motif';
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

export default function PublicProfil({ profile }: { profile: ProfileContent }) {
    const { contact, portalUnits: units } = usePage().props;
    const scope = useRef<HTMLDivElement>(null);

    useReveal(scope);

    const [leadValue, ...otherValues] = profile.values;

    return (
        <div ref={scope}>
            <Head title="Profil Yayasan">
                <meta
                    name="description"
                    content="Sejarah, visi, misi, nilai, pengurus, dan fasilitas Yayasan Pendidikan Islam Putra Harapan Purwokerto."
                />
            </Head>

            {/* HERO — lingkaran pembinaan dengan lambang yayasan */}
            <section className="relative isolate overflow-hidden bg-forest-deep text-bone">
                <PortalMotif
                    variant="star"
                    className="-z-10 text-brass/[0.07]"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 -right-[70%] -z-10 aspect-square w-[150vw] -translate-y-1/2 rounded-full border border-brass/15 sm:-right-[45%] sm:w-[115vw] lg:-right-[14%] lg:w-[62vw]"
                >
                    <div className="absolute inset-[12%] rounded-full border border-brass/20" />
                    <div className="absolute inset-[27%] rounded-full border border-dashed border-brass/35" />
                    <div className="absolute inset-[42%] rounded-full bg-brass/10" />
                </div>

                <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 md:py-28 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:py-32">
                    <div data-reveal>
                        <p className="font-display text-lg text-brass md:text-xl">
                            Yayasan Pendidikan Islam Putra Harapan
                        </p>
                        <h1 className="mt-4 max-w-2xl font-display text-[clamp(2.6rem,6vw,4.9rem)] leading-[0.98] tracking-tight">
                            {profile.heading}
                        </h1>
                        <p className="mt-6 max-w-xl text-base leading-relaxed text-bone/75 md:text-lg">
                            Delapan unit pendidikan dari TPA hingga SMA Boarding
                            School berjalan dalam satu arah pembinaan: iman,
                            ilmu, amal, dan akhlak mulia.
                        </p>
                        <div className="mt-8 flex flex-wrap gap-3">
                            <Link
                                href={unitsPage()}
                                className="inline-flex items-center gap-2 rounded-full bg-brass px-5 py-3 text-sm font-medium text-ink transition-colors hover:bg-bone"
                            >
                                Kenali unit pendidikan
                                <ArrowRight
                                    className="size-4"
                                    aria-hidden="true"
                                />
                            </Link>
                            <a
                                href={contact.ppdb_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 rounded-full border border-bone/30 px-5 py-3 text-sm text-bone transition-colors hover:border-bone hover:bg-bone hover:text-forest"
                            >
                                Daftar PPDB
                            </a>
                        </div>
                    </div>

                    <div
                        data-reveal
                        className="relative mx-auto flex aspect-square w-full max-w-[300px] items-center justify-center sm:max-w-[380px] lg:max-w-[460px]"
                    >
                        <div
                            aria-hidden="true"
                            className="absolute inset-0 rounded-full border border-brass/25"
                        />
                        <div
                            aria-hidden="true"
                            className="absolute inset-[10%] rounded-full border border-dashed border-brass/45"
                        />
                        <div
                            aria-hidden="true"
                            className="absolute inset-[20%] rounded-full border border-bone/15"
                        />
                        <div className="relative z-10 flex size-[48%] items-center justify-center overflow-hidden rounded-full bg-bone shadow-[0_28px_70px_-30px_rgba(0,0,0,0.65)] ring-[10px] ring-brass/20">
                            <img
                                src="/img/logo-yayasan.jpg"
                                alt="Logo Yayasan Pendidikan Islam Putra Harapan"
                                className="size-full object-contain p-3"
                            />
                        </div>
                        <div
                            aria-hidden="true"
                            className="absolute top-[6%] left-[48%] size-2.5 rounded-full bg-brass"
                        />
                        <div
                            aria-hidden="true"
                            className="absolute right-[9%] bottom-[22%] size-2 rounded-full bg-brass/70"
                        />
                        <div
                            aria-hidden="true"
                            className="absolute bottom-[13%] left-[15%] size-1.5 rounded-full bg-bone/60"
                        />
                    </div>
                </div>
            </section>

            {/* CERITA — pembuka editorial dengan foto berbingkai lengkung */}
            <section className="relative isolate overflow-hidden bg-bone">
                <PortalMotif
                    variant="dots"
                    className="-z-10 text-forest/[0.08]"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-28 -left-36 -z-10 size-[26rem] rounded-full border border-line/80"
                >
                    <div className="absolute inset-[14%] rounded-full border border-line/60" />
                </div>

                <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
                    <div className="grid gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:gap-16">
                        <figure
                            data-reveal
                            className="relative mx-auto w-full max-w-sm lg:mx-0"
                        >
                            <div
                                aria-hidden="true"
                                className="absolute -right-4 -bottom-4 -z-10 size-40 rounded-full border border-brass/60 sm:size-52"
                            />
                            <div className="overflow-hidden rounded-t-[999px] rounded-b-[2rem] border border-line bg-sand">
                                <img
                                    src="/images/portal/sd-1.jpg"
                                    alt="Kegiatan belajar siswa di lingkungan Putra Harapan"
                                    loading="lazy"
                                    className="aspect-[3/4] w-full object-cover"
                                />
                            </div>
                            <figcaption className="mt-4 max-w-xs text-xs leading-relaxed text-ink/55">
                                Suasana kegiatan belajar di lingkungan Putra
                                Harapan Purwokerto.
                            </figcaption>
                        </figure>

                        <div
                            data-reveal
                            className="space-y-5 text-base leading-relaxed text-ink/75 md:text-lg"
                        >
                            {profile.intro_paragraphs.map(
                                (paragraph, index) => (
                                    <p
                                        key={index}
                                        className={
                                            index === 0
                                                ? 'first-letter:float-left first-letter:mr-3 first-letter:font-display first-letter:text-[4.25rem] first-letter:leading-[0.78] first-letter:text-forest md:first-letter:text-[5rem]'
                                                : undefined
                                        }
                                    >
                                        {paragraph}
                                    </p>
                                ),
                            )}
                        </div>
                    </div>
                </div>

                <div
                    aria-hidden="true"
                    className="grid h-20 grid-cols-4 sm:h-28 md:h-36"
                >
                    {[
                        '/images/portal/sd-2.jpg',
                        '/images/portal/smp-3.jpeg',
                        '/images/portal/sd-5.jpg',
                        '/images/portal/sma-1.jpg',
                    ].map((src) => (
                        <div
                            key={src}
                            className="relative overflow-hidden border-r border-bone/20 last:border-r-0"
                        >
                            <img
                                src={src}
                                alt=""
                                loading="lazy"
                                className="size-full object-cover grayscale-[35%]"
                            />
                            <div className="absolute inset-0 bg-forest-deep/55 mix-blend-multiply" />
                        </div>
                    ))}
                </div>
            </section>

            {/* VISI & MISI — piringan visi dan daftar misi */}
            <section className="relative isolate overflow-hidden bg-forest-deep text-bone">
                <img
                    src="/images/portal/tekstur-abstrak.png"
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    className="pointer-events-none absolute inset-0 -z-20 size-full object-cover opacity-60"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 -z-10 bg-forest-deep/65"
                />
                <PortalMotif
                    variant="star"
                    className="-z-10 text-brass/[0.08]"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-[45%] -left-[20%] -z-10 aspect-square w-[70vw] rounded-full border border-bone/10"
                >
                    <div className="absolute inset-[18%] rounded-full border border-brass/15" />
                </div>

                <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 md:py-28 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:gap-16">
                    <div
                        data-reveal
                        className="relative overflow-hidden rounded-[2.5rem] border border-brass/25 bg-forest-deep/85 p-8 md:p-12"
                    >
                        <PortalMotif
                            variant="star"
                            className="text-bone/[0.05]"
                        />
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -top-24 -right-20 size-64 rounded-full border border-brass/20"
                        >
                            <div className="absolute inset-[18%] rounded-full bg-brass/10" />
                        </div>
                        <h2 className="relative font-display text-2xl text-brass md:text-3xl">
                            Visi
                        </h2>
                        <p className="relative mt-5 max-w-2xl font-display text-2xl leading-snug tracking-tight text-bone md:text-4xl">
                            {profile.vision}
                        </p>
                    </div>

                    <div data-reveal>
                        <h2 className="font-display text-3xl leading-tight tracking-tight md:text-5xl">
                            Misi
                        </h2>
                        <ol className="mt-8 space-y-6 border-l border-brass/30 pl-6">
                            {profile.missions.map((item, index) => (
                                <li
                                    key={index}
                                    className="relative text-base leading-relaxed text-bone/80 md:text-lg"
                                >
                                    <span
                                        aria-hidden="true"
                                        className="absolute top-2 -left-[1.9rem] size-2 rounded-full bg-brass ring-4 ring-forest"
                                    />
                                    {item}
                                </li>
                            ))}
                        </ol>
                    </div>
                </div>
            </section>

            {/* NILAI — satu nilai utama dan kartu nilai lain */}
            <section className="relative isolate overflow-hidden bg-paper">
                <PortalMotif
                    variant="dots"
                    className="-z-10 text-forest/[0.06]"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-24 -right-24 -z-10 size-80 rounded-full border border-line/80"
                >
                    <div className="absolute inset-[18%] rounded-full border border-line/60" />
                </div>
                <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
                    <h2
                        data-reveal
                        className="max-w-lg font-display text-3xl leading-tight tracking-tight md:text-5xl"
                    >
                        Nilai yang dijaga setiap hari.
                    </h2>

                    {leadValue && (
                        <article
                            data-reveal
                            className="relative mt-12 overflow-hidden rounded-[2.5rem] bg-forest px-7 py-10 text-bone md:px-12 md:py-14"
                        >
                            <PortalMotif
                                variant="star"
                                className="text-bone/[0.06]"
                            />
                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute -right-16 -bottom-24 size-64 rounded-full border border-brass/25 sm:size-80"
                            >
                                <div className="absolute inset-[22%] rounded-full bg-brass/10" />
                            </div>
                            <div className="relative grid gap-6 md:grid-cols-[0.9fr_1.1fr] md:items-end">
                                <h3 className="font-display text-4xl leading-[0.95] tracking-tight md:text-6xl">
                                    {leadValue.title}
                                </h3>
                                <p className="max-w-xl text-base leading-relaxed text-bone/80 md:text-lg">
                                    {leadValue.description}
                                </p>
                            </div>
                        </article>
                    )}

                    {otherValues.length > 0 && (
                        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                            {otherValues.map((value, index) => (
                                <article
                                    key={index}
                                    data-reveal
                                    className="rounded-[2rem] border border-line bg-bone p-7 transition-colors hover:border-forest/35"
                                >
                                    <span
                                        aria-hidden="true"
                                        className="ring-bullet"
                                    />
                                    <h3 className="mt-5 font-display text-2xl leading-tight tracking-tight text-forest md:text-3xl">
                                        {value.title}
                                    </h3>
                                    <p className="mt-3 text-sm leading-relaxed text-ink/70 md:text-base">
                                        {value.description}
                                    </p>
                                </article>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            {/* PENGURUS — direktori dengan monogram */}
            <section className="bg-bone">
                <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
                    <div className="grid gap-8 lg:grid-cols-[0.82fr_1.18fr] lg:items-start lg:gap-12">
                        <div
                            data-reveal
                            className="relative overflow-hidden rounded-[2.5rem] bg-forest-deep p-8 text-bone md:p-10 lg:sticky lg:top-24"
                        >
                            <PortalMotif
                                variant="star"
                                className="text-brass/[0.1]"
                            />
                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute -right-16 -bottom-24 size-64 rounded-full border border-brass/20"
                            >
                                <div className="absolute inset-[22%] rounded-full bg-brass/10" />
                            </div>
                            <h2 className="relative font-display text-3xl leading-tight tracking-tight md:text-5xl">
                                Pengurus yayasan.
                            </h2>
                            <p className="relative mt-5 max-w-md text-sm leading-relaxed text-bone/70 md:text-base">
                                Pengurus bekerja bersama kepala sekolah dan
                                komite untuk menjaga arah pendidikan, sarana,
                                serta keberlanjutan lembaga.
                            </p>
                        </div>

                        <ul className="grid gap-4 sm:grid-cols-2">
                            {profile.board_members.map((person, index) => (
                                <li
                                    key={index}
                                    data-reveal
                                    className="flex items-center gap-4 rounded-2xl border border-line bg-paper p-4 md:p-5"
                                >
                                    <span
                                        aria-hidden="true"
                                        className="flex size-12 shrink-0 items-center justify-center rounded-full bg-forest font-display text-base text-bone ring-4 ring-sand/80"
                                    >
                                        {monogram(person.name)}
                                    </span>
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium text-ink md:text-base">
                                            {person.name}
                                        </p>
                                        <p className="mt-0.5 text-xs text-ink/55 md:text-sm">
                                            {person.role}
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </section>

            {/* FASILITAS — pita sand dengan daftar di kartu */}
            <section className="relative isolate overflow-hidden bg-sand/70">
                <PortalMotif
                    variant="grid"
                    className="-z-10 text-forest/[0.08]"
                />
                <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
                    <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
                        <div data-reveal>
                            <h2 className="font-display text-3xl leading-tight tracking-tight md:text-5xl">
                                Fasilitas bersama.
                            </h2>
                            {profile.facilities_intro && (
                                <p className="mt-5 max-w-md text-sm leading-relaxed text-ink/70 md:text-base">
                                    {profile.facilities_intro}
                                </p>
                            )}
                        </div>

                        <div
                            data-reveal
                            className="overflow-hidden rounded-[2.5rem] border border-line/80 bg-bone"
                        >
                            <div className="relative h-36 overflow-hidden sm:h-44">
                                <img
                                    src="/images/portal/smp-3.jpeg"
                                    alt="Kegiatan belajar siswa di lingkungan Putra Harapan"
                                    loading="lazy"
                                    className="size-full object-cover"
                                />
                                <div
                                    aria-hidden="true"
                                    className="absolute inset-0 bg-forest-deep/20 mix-blend-multiply"
                                />
                            </div>
                            <div className="p-7 md:p-10">
                                <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                                    {profile.facilities.map((item, index) => (
                                        <li
                                            key={index}
                                            className="flex gap-3 text-sm leading-relaxed text-ink/80 md:text-base"
                                        >
                                            <span
                                                aria-hidden="true"
                                                className="ring-bullet mt-2"
                                            />
                                            {item}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* CTA — ajakan dan tautan unit */}
            <section className="relative isolate overflow-hidden bg-brass text-ink">
                <PortalMotif
                    variant="star"
                    className="-z-10 text-forest/[0.08]"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-[60%] -right-[18%] -z-10 aspect-square w-[70vw] rounded-full border border-forest/15"
                >
                    <div className="absolute inset-[20%] rounded-full border border-forest/10" />
                </div>

                <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 md:py-20 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:gap-16">
                    <div data-reveal>
                        <h2 className="max-w-2xl font-display text-3xl leading-tight tracking-tight md:text-5xl">
                            Ingin mengenal yayasan lebih dekat?
                        </h2>
                        <p className="mt-4 max-w-lg text-sm leading-relaxed text-ink/75 md:text-base">
                            Kunjungi unit yang dituju atau hubungi panitia PPDB
                            di{' '}
                            <span className="whitespace-nowrap">
                                {contact.ppdb_phone}
                            </span>
                            .
                        </p>
                        <div className="mt-8 flex flex-wrap gap-3">
                            <a
                                href={contact.ppdb_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-3 text-sm font-medium text-bone transition-colors hover:bg-forest-deep"
                            >
                                Daftar PPDB
                                <ArrowRight
                                    className="size-4"
                                    aria-hidden="true"
                                />
                            </a>
                            <a
                                href={`tel:${contact.ppdb_phone.replace(/\D/g, '')}`}
                                className="inline-flex items-center gap-2 rounded-full border border-ink/25 px-5 py-3 text-sm transition-colors hover:border-ink hover:bg-bone"
                            >
                                Telepon panitia
                            </a>
                        </div>
                    </div>

                    <div data-reveal>
                        <p className="font-display text-xl md:text-2xl">
                            Unit pendidikan
                        </p>
                        <ul className="mt-4 grid grid-cols-2 gap-x-6">
                            {units.map((unit) => (
                                <li key={unit.slug}>
                                    <Link
                                        href={`${unitsPage().url}#${unit.slug}`}
                                        className="group flex items-center justify-between gap-2 border-b border-ink/20 py-2.5 text-sm transition-colors hover:border-ink"
                                    >
                                        <span>{unit.level}</span>
                                        <ArrowUpRight
                                            className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                                            aria-hidden="true"
                                        />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </section>
        </div>
    );
}

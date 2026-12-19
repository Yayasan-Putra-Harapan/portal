import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowUpRight } from 'lucide-react';
import { useRef } from 'react';
import { PortalMotif } from '@/components/portal/portal-motif';
import { useReveal } from '@/lib/gsap';
import { show as feedbackShow } from '@/routes/public/feedback';
import { units as unitsPage } from '@/routes/public';
import { index as surveyIndex } from '@/actions/App/Http/Controllers/Public/SurveyController';

export default function PublicContact() {
    const { portalUnits: units, contact } = usePage().props;
    const scope = useRef<HTMLDivElement>(null);

    useReveal(scope);

    return (
        <div ref={scope}>
            <Head title="Kontak">
                <meta
                    name="description"
                    content="Alamat, telepon, email, dan kontak setiap unit Yayasan Pendidikan Islam Putra Harapan Purwokerto."
                />
            </Head>

            {/* HERO */}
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
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 -right-[35%] -z-10 aspect-square w-[70vw] -translate-y-1/2 rounded-full border border-brass/15"
                >
                    <div className="absolute inset-[18%] rounded-full border border-dashed border-brass/30" />
                </div>

                <div className="mx-auto max-w-6xl px-5 py-16 md:py-24">
                    <div data-reveal className="max-w-3xl">
                        <p className="font-display text-lg text-brass md:text-xl">
                            Yayasan Pendidikan Islam Putra Harapan
                        </p>
                        <h1 className="mt-4 font-display text-[clamp(2.6rem,6vw,4.8rem)] leading-[0.98] tracking-tight">
                            Hubungi kami.
                        </h1>
                        <p className="mt-6 max-w-2xl text-base leading-relaxed text-bone/75 md:text-lg">
                            Kantor yayasan melayani informasi umum dan
                            administrasi. Untuk pertanyaan akademik atau
                            kunjungan sekolah, hubungi unit yang dituju.
                        </p>
                        <div className="mt-8 flex flex-wrap gap-3">
                            <a
                                href={`mailto:${contact.email}?subject=Informasi%20Putra%20Harapan`}
                                className="inline-flex items-center gap-2 rounded-full bg-brass px-5 py-3 text-sm font-medium text-ink transition-colors hover:bg-bone"
                            >
                                Kirim email
                                <ArrowUpRight
                                    className="size-4"
                                    aria-hidden="true"
                                />
                            </a>
                            <a
                                href="#kontak-jenjang"
                                className="inline-flex items-center gap-2 rounded-full border border-bone/30 px-5 py-3 text-sm text-bone transition-colors hover:border-bone hover:bg-bone hover:text-forest"
                            >
                                Kontak unit pendidikan
                            </a>
                        </div>
                    </div>
                </div>
            </section>

            {/* KANTOR & PETA */}
            <section className="relative isolate overflow-hidden bg-bone">
                <PortalMotif
                    variant="dots"
                    className="-z-10 text-forest/[0.06]"
                />
                <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:py-24 lg:grid-cols-[0.92fr_1.08fr]">
                    <div
                        data-reveal
                        className="rounded-[2.5rem] border border-line bg-paper p-7 md:p-10"
                    >
                        <h2 className="font-display text-3xl leading-tight tracking-tight md:text-4xl">
                            Kantor yayasan
                        </h2>
                        <address className="mt-6 space-y-4 text-base leading-relaxed text-ink/75 not-italic">
                            <p>{contact.office}</p>
                            <p>
                                <a
                                    href={`tel:${contact.phone.replace(/\D/g, '')}`}
                                    className="block transition-colors hover:text-forest"
                                >
                                    {contact.phone}
                                </a>
                                <a
                                    href={`tel:${contact.ppdb_phone.replace(/\D/g, '')}`}
                                    className="block transition-colors hover:text-forest"
                                >
                                    {contact.ppdb_phone} (panitia PPDB)
                                </a>
                            </p>
                            <p>
                                <a
                                    href={`mailto:${contact.email}`}
                                    className="break-all transition-colors hover:text-forest"
                                >
                                    {contact.email}
                                </a>
                            </p>
                        </address>

                        <dl className="mt-8 grid gap-4 border-t border-line/80 pt-6 text-sm sm:grid-cols-2">
                            <div>
                                <dt className="text-ink/50">Jam layanan</dt>
                                <dd className="mt-1 text-ink/80">
                                    {contact.hours}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-ink/50">Wilayah</dt>
                                <dd className="mt-1 text-ink/80">
                                    {contact.region}
                                </dd>
                            </div>
                        </dl>

                        <div className="mt-8 flex flex-wrap gap-3">
                            <a
                                href={`mailto:${contact.email}?subject=Informasi%20Putra%20Harapan`}
                                className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-3 text-sm font-medium text-bone transition-colors hover:bg-forest-deep"
                            >
                                Kirim email
                                <ArrowUpRight
                                    className="size-4"
                                    aria-hidden="true"
                                />
                            </a>
                            <a
                                href={`tel:${contact.ppdb_phone.replace(/\D/g, '')}`}
                                className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-3 text-sm transition-colors hover:border-ink"
                            >
                                Telepon panitia
                            </a>
                            <Link
                                href={feedbackShow()}
                                className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-3 text-sm transition-colors hover:border-ink"
                            >
                                Kirim kritik &amp; saran
                                <ArrowUpRight
                                    className="size-4"
                                    aria-hidden="true"
                                />
                            </Link>
                            <Link
                                href={surveyIndex.url()}
                                className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-3 text-sm transition-colors hover:border-ink"
                            >
                                Isi survei layanan
                                <ArrowUpRight
                                    className="size-4"
                                    aria-hidden="true"
                                />
                            </Link>
                        </div>
                    </div>

                    <div data-reveal className="relative">
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -right-5 -bottom-5 -z-10 size-36 rounded-full border border-brass/55 sm:size-52"
                        />
                        <div className="overflow-hidden rounded-[2.5rem] border border-line">
                            <iframe
                                title="Peta lokasi Yayasan Putra Harapan Purwokerto"
                                src={`https://www.google.com/maps?q=${encodeURIComponent(contact.map_query)}&output=embed`}
                                loading="lazy"
                                referrerPolicy="no-referrer-when-downgrade"
                                className="h-[360px] w-full border-0 grayscale-[25%] md:h-[480px]"
                            />
                        </div>
                        {contact.map_note && (
                            <p className="mt-4 text-sm text-ink/50">
                                {contact.map_note}
                            </p>
                        )}
                    </div>
                </div>
            </section>

            {/* KONTAK TIAP JENJANG */}
            <section
                id="kontak-jenjang"
                className="relative isolate scroll-mt-24 overflow-hidden bg-sand/70"
            >
                <PortalMotif
                    variant="grid"
                    className="-z-10 text-forest/[0.08]"
                />
                <div className="mx-auto max-w-6xl px-5 py-16 md:py-24">
                    <div
                        data-reveal
                        className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between"
                    >
                        <div>
                            <h2 className="font-display text-3xl leading-tight tracking-tight md:text-5xl">
                                Kontak setiap jenjang
                            </h2>
                            <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink/65 md:text-base">
                                Setiap unit punya alamat, telepon, dan email
                                sendiri. Pilih unit yang dituju untuk
                                menghubungi langsung.
                            </p>
                        </div>
                        <Link
                            href={unitsPage()}
                            className="inline-flex items-center gap-2 self-start rounded-full border border-forest/20 bg-bone px-5 py-2.5 text-sm font-medium text-forest transition-colors hover:border-forest hover:bg-forest hover:text-bone md:self-auto"
                        >
                            Profil unit pendidikan
                            <ArrowUpRight
                                className="size-4"
                                aria-hidden="true"
                            />
                        </Link>
                    </div>

                    <ul className="mt-10 grid gap-4 sm:grid-cols-2">
                        {units.map((unit) => (
                            <li
                                key={unit.slug}
                                data-reveal
                                className="group flex flex-col rounded-[2rem] border border-line/80 bg-bone p-6 md:p-7"
                            >
                                <div className="flex items-start justify-between gap-4">
                                    <div>
                                        <span className="inline-flex rounded-full bg-forest px-3 py-1 text-xs font-medium text-bone">
                                            {unit.level}
                                        </span>
                                        <h3 className="mt-4 font-display text-xl leading-tight tracking-tight md:text-2xl">
                                            {unit.name}
                                        </h3>
                                        <p className="mt-1 text-sm text-ink/50">
                                            {unit.ages}
                                        </p>
                                    </div>
                                    <Link
                                        href={`${unitsPage().url}#${unit.slug}`}
                                        aria-label={`Lihat profil ${unit.name}`}
                                        className="grid size-9 shrink-0 place-items-center rounded-full border border-line text-forest transition-colors group-hover:border-forest group-hover:bg-forest group-hover:text-bone"
                                    >
                                        <ArrowUpRight
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                    </Link>
                                </div>

                                <div className="mt-5 grid gap-2 border-t border-line/70 pt-5 text-sm text-ink/75">
                                    {!unit.address &&
                                        !unit.phone &&
                                        !unit.email &&
                                        !unit.website && (
                                            <p className="leading-relaxed text-ink/55">
                                                Kontak unit ini dapat ditanyakan
                                                melalui kantor yayasan.
                                            </p>
                                        )}
                                    {unit.address && (
                                        <p className="leading-relaxed">
                                            {unit.address}
                                        </p>
                                    )}
                                    {unit.phone && (
                                        <a
                                            href={`tel:${unit.phone.replace(/\D/g, '')}`}
                                            className="transition-colors hover:text-forest"
                                        >
                                            {unit.phone}
                                        </a>
                                    )}
                                    {unit.email && (
                                        <a
                                            href={`mailto:${unit.email}`}
                                            className="break-all transition-colors hover:text-forest"
                                        >
                                            {unit.email}
                                        </a>
                                    )}
                                    {unit.website && (
                                        <a
                                            href={unit.website}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-1.5 text-forest hover:text-moss"
                                        >
                                            Situs {unit.level}
                                            <ArrowUpRight
                                                className="size-3.5"
                                                aria-hidden="true"
                                            />
                                        </a>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>
        </div>
    );
}

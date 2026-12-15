import { Head, Link } from '@inertiajs/react';
import { ArrowUpRight } from 'lucide-react';
import { useRef } from 'react';
import { PageHero } from '@/components/portal/page-hero';
import { units, yayasan } from '@/data/portal';
import { useReveal } from '@/lib/gsap';
import { show as feedbackShow } from '@/routes/public/feedback';
import { index as surveyIndex } from '@/actions/App/Http/Controllers/Public/SurveyController';

export default function PublicContact() {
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

            <PageHero
                title="Hubungi kami."
                lead="Kantor yayasan melayani informasi umum dan administrasi. Untuk pertanyaan akademik atau kunjungan sekolah, hubungi unit yang dituju."
            />

            <section className="mx-auto max-w-6xl px-5 py-16 md:py-24">
                <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
                    <div data-reveal>
                        <h2 className="font-display text-2xl leading-tight tracking-tight md:text-3xl">
                            Kantor yayasan
                        </h2>
                        <address className="mt-5 space-y-4 text-base leading-relaxed text-ink/75 not-italic">
                            <p>{yayasan.office}</p>
                            <p>
                                <a
                                    href={`tel:${yayasan.phone.replace(/\D/g, '')}`}
                                    className="block hover:text-ink"
                                >
                                    {yayasan.phone}
                                </a>
                                <a
                                    href={`tel:${yayasan.ppdbPhone.replace(/\D/g, '')}`}
                                    className="block hover:text-ink"
                                >
                                    {yayasan.ppdbPhone} (panitia PPDB)
                                </a>
                            </p>
                            <p>
                                <a
                                    href={`mailto:${yayasan.email}`}
                                    className="break-all hover:text-ink"
                                >
                                    {yayasan.email}
                                </a>
                            </p>
                        </address>

                        <dl className="mt-8 space-y-3 text-sm">
                            <div>
                                <dt className="text-ink/50">Jam layanan</dt>
                                <dd className="mt-0.5 text-ink/80">
                                    {yayasan.hours}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-ink/50">Wilayah</dt>
                                <dd className="mt-0.5 text-ink/80">
                                    {yayasan.region}
                                </dd>
                            </div>
                        </dl>

                        <div className="mt-8 flex flex-wrap gap-3">
                            <a
                                href={`mailto:${yayasan.email}?subject=Informasi%20Putra%20Harapan`}
                                className="inline-flex items-center gap-2 bg-forest px-5 py-3 text-sm font-medium text-bone transition-colors hover:bg-forest-deep"
                            >
                                Kirim email
                                <ArrowUpRight
                                    className="size-4"
                                    aria-hidden="true"
                                />
                            </a>
                            <a
                                href={`tel:${yayasan.ppdbPhone.replace(/\D/g, '')}`}
                                className="inline-flex items-center gap-2 border border-line px-5 py-3 text-sm transition-colors hover:border-ink"
                            >
                                Telepon panitia
                            </a>
                            <Link
                                href={feedbackShow()}
                                className="inline-flex items-center gap-2 border border-line px-5 py-3 text-sm transition-colors hover:border-ink"
                            >
                                Kirim kritik & saran
                                <ArrowUpRight
                                    className="size-4"
                                    aria-hidden="true"
                                />
                            </Link>
                            <Link
                                href={surveyIndex.url()}
                                className="inline-flex items-center gap-2 border border-line px-5 py-3 text-sm transition-colors hover:border-ink"
                            >
                                Isi survei layanan
                                <ArrowUpRight
                                    className="size-4"
                                    aria-hidden="true"
                                />
                            </Link>
                        </div>
                    </div>

                    <div data-reveal>
                        <iframe
                            title="Peta lokasi Yayasan Putra Harapan Purwokerto"
                            src={`https://www.google.com/maps?q=${yayasan.mapQuery}&output=embed`}
                            loading="lazy"
                            referrerPolicy="no-referrer-when-downgrade"
                            className="h-[360px] w-full rounded-[2rem] border-0 grayscale-[25%] md:h-[460px]"
                        />
                        <p className="mt-3 text-sm text-ink/50">
                            Peta mengarah ke kantor yayasan di Jl. Ks. Tubun,
                            Purwokerto Barat.
                        </p>
                    </div>
                </div>
            </section>

            <section className="bg-paper">
                <div className="mx-auto max-w-6xl px-5 py-16 md:py-24">
                    <h2
                        data-reveal
                        className="font-display text-2xl leading-tight tracking-tight md:text-3xl"
                    >
                        Kontak setiap jenjang
                    </h2>

                    <ul className="mt-8">
                        {units.map((unit) => (
                            <li
                                key={unit.slug}
                                data-reveal
                                className="grid gap-3 py-7 md:grid-cols-[220px_1fr] md:gap-10"
                            >
                                <div>
                                    <h3 className="font-display text-xl leading-tight tracking-tight">
                                        {unit.name}
                                    </h3>
                                    <p className="mt-1 text-sm text-ink/50">
                                        {unit.ages}
                                    </p>
                                </div>
                                <div className="grid gap-2 text-sm text-ink/75 sm:grid-cols-2">
                                    <p className="sm:col-span-2">
                                        {unit.address}
                                    </p>
                                    <a
                                        href={`tel:${unit.phone.replace(/\D/g, '')}`}
                                        className="hover:text-ink"
                                    >
                                        {unit.phone}
                                    </a>
                                    <a
                                        href={`mailto:${unit.email}`}
                                        className="break-all hover:text-ink"
                                    >
                                        {unit.email}
                                    </a>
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
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>
        </div>
    );
}

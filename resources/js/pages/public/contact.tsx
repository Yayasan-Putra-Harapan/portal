import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowUpRight } from 'lucide-react';
import { useRef } from 'react';
import { PageHero } from '@/components/portal/page-hero';
import { MoreLink } from '@/components/portal/portal-blocks';
import { whatsappUrl } from '@/data/portal';
import {
    buttonAccent,
    buttonDark,
    buttonOutline,
    container,
    heading,
} from '@/lib/portal-ui';
import { unitTone } from '@/lib/unit-tone';
import { cn } from '@/lib/utils';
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

            <PageHero
                title="Hubungi kami."
                lead="Kantor yayasan melayani informasi umum dan administrasi. Untuk pertanyaan akademik atau kunjungan sekolah, hubungi unit yang dituju."
            >
                <div className="flex flex-wrap gap-3">
                    <a
                        href={whatsappUrl(contact.ppdb_phone)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonAccent}
                    >
                        WhatsApp panitia PPDB
                        <ArrowUpRight className="size-4" aria-hidden="true" />
                    </a>
                    <a href="#kontak-jenjang" className={buttonOutline}>
                        Kontak unit pendidikan
                    </a>
                </div>
            </PageHero>

            {/* KANTOR DAN PETA */}
            <section
                className={cn(
                    container,
                    'grid gap-12 py-16 md:py-24 lg:grid-cols-[1fr_1.15fr] lg:gap-16',
                )}
            >
                <div>
                    <h2 className={heading}>Kantor yayasan</h2>
                    <dl className="mt-8 border-t-2 border-nila text-lg">
                        <ContactRow label="Alamat">{contact.office}</ContactRow>
                        <ContactRow label="Telepon">
                            <a
                                href={`tel:${contact.phone.replace(/\D/g, '')}`}
                                className="underline-offset-4 hover:underline"
                            >
                                {contact.phone}
                            </a>
                        </ContactRow>
                        <ContactRow label="Panitia PPDB">
                            <a
                                href={`tel:${contact.ppdb_phone.replace(/\D/g, '')}`}
                                className="underline-offset-4 hover:underline"
                            >
                                {contact.ppdb_phone}
                            </a>
                        </ContactRow>
                        <ContactRow label="Email">
                            <a
                                href={`mailto:${contact.email}`}
                                className="break-all underline-offset-4 hover:underline"
                            >
                                {contact.email}
                            </a>
                        </ContactRow>
                        <ContactRow label="Jam layanan">
                            {contact.hours}
                        </ContactRow>
                    </dl>
                    <a
                        href={`mailto:${contact.email}?subject=Informasi%20Putra%20Harapan`}
                        className={cn(buttonDark, 'mt-8')}
                    >
                        Kirim email
                        <ArrowUpRight className="size-4" aria-hidden="true" />
                    </a>
                </div>

                <div>
                    <iframe
                        title="Peta lokasi Yayasan Putra Harapan Purwokerto"
                        src={`https://www.google.com/maps?q=${encodeURIComponent(contact.map_query)}&output=embed`}
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                        className="h-[24rem] w-full rounded-2xl border-0 bg-abu lg:h-[36rem]"
                    />
                    {contact.map_note && (
                        <p className="mt-4 text-base text-nila/80">
                            {contact.map_note}
                        </p>
                    )}
                </div>
            </section>

            {/* MASUKAN DAN SURVEI */}
            <section className={cn(container, 'grid gap-4 md:grid-cols-2')}>
                <Link
                    href={feedbackShow()}
                    className="group flex items-center justify-between gap-6 rounded-2xl bg-langit p-7 md:p-9"
                >
                    <span className="font-kufi text-2xl leading-tight font-bold decoration-2 underline-offset-4 group-hover:underline">
                        Kirim kritik &amp; saran
                    </span>
                    <ArrowUpRight
                        className="size-7 shrink-0"
                        aria-hidden="true"
                    />
                </Link>
                <Link
                    href={surveyIndex.url()}
                    className="group flex items-center justify-between gap-6 rounded-2xl bg-kunyit p-7 md:p-9"
                >
                    <span className="font-kufi text-2xl leading-tight font-bold decoration-2 underline-offset-4 group-hover:underline">
                        Isi survei layanan
                    </span>
                    <ArrowUpRight
                        className="size-7 shrink-0"
                        aria-hidden="true"
                    />
                </Link>
            </section>

            {/* KONTAK TIAP JENJANG */}
            <section
                id="kontak-jenjang"
                className={cn(container, 'scroll-mt-20 py-20 md:py-28')}
            >
                <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
                    <h2 className={heading}>Kontak setiap jenjang</h2>
                    <MoreLink href={unitsPage()}>
                        Profil unit pendidikan
                    </MoreLink>
                </div>
                <p className="mt-5 max-w-2xl text-lg leading-relaxed text-nila/85">
                    Setiap unit punya alamat, telepon, dan email sendiri. Pilih
                    unit yang dituju untuk menghubungi langsung.
                </p>

                <ul className="mt-12 grid gap-x-12 md:grid-cols-2">
                    {units.map((unit) => (
                        <li
                            key={unit.slug}
                            className="grid gap-5 border-t-2 border-nila py-8 sm:grid-cols-[7rem_1fr]"
                        >
                            <span
                                className={cn(
                                    'khatam hidden size-28 place-items-center p-5 text-center font-kufi text-[15px] leading-tight font-bold sm:grid',
                                    unit.slug === 'sma'
                                        ? 'bg-abu text-nila'
                                        : unitTone(unit.slug),
                                )}
                                aria-hidden="true"
                            >
                                {unit.level}
                            </span>
                            <div className="space-y-1.5 text-base">
                                <h3 className="mb-3 font-kufi text-xl leading-snug font-bold">
                                    <Link
                                        href={`${unitsPage().url}#${unit.slug}`}
                                        className="underline-offset-4 hover:underline"
                                    >
                                        {unit.name}
                                    </Link>
                                </h3>
                                {!unit.address &&
                                    !unit.phone &&
                                    !unit.email &&
                                    !unit.website && (
                                        <p className="leading-relaxed">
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
                                    <p>
                                        <a
                                            href={`tel:${unit.phone.replace(/\D/g, '')}`}
                                            className="underline-offset-4 hover:underline"
                                        >
                                            {unit.phone}
                                        </a>
                                    </p>
                                )}
                                {unit.email && (
                                    <p>
                                        <a
                                            href={`mailto:${unit.email}`}
                                            className="break-all underline-offset-4 hover:underline"
                                        >
                                            {unit.email}
                                        </a>
                                    </p>
                                )}
                                {unit.website && (
                                    <p>
                                        <a
                                            href={unit.website}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-1.5 font-semibold text-laut underline-offset-4 hover:underline"
                                        >
                                            Situs {unit.level}
                                            <ArrowUpRight
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                        </a>
                                    </p>
                                )}
                            </div>
                        </li>
                    ))}
                </ul>
            </section>
        </div>
    );
}

function ContactRow({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) {
    return (
        <div className="grid gap-x-6 gap-y-1 border-b border-abu py-4 sm:grid-cols-[9rem_1fr]">
            <dt className="text-base text-nila/80">{label}</dt>
            <dd className="leading-relaxed font-semibold">{children}</dd>
        </div>
    );
}

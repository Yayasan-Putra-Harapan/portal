import { Link, usePage } from '@inertiajs/react';
import { ArrowUpRight } from 'lucide-react';
import { useRef } from 'react';
import { yayasan } from '@/data/portal';
import { useReveal } from '@/lib/gsap';
import { home } from '@/routes';
import {
    agenda,
    contact,
    galeri,
    profil,
    program,
    units as unitsPage,
} from '@/routes/public';
import { index as beritaIndex } from '@/routes/public/berita';
import { index as pengumumanIndex } from '@/routes/public/pengumuman';
import { show as feedbackShow } from '@/routes/public/feedback';
import { index as surveyIndex } from '@/actions/App/Http/Controllers/Public/SurveyController';

const profilLinks = [
    { label: 'Tentang Yayasan', href: profil() },
    { label: 'Jenjang Pendidikan', href: unitsPage() },
    { label: 'Program', href: program() },
];

const informasiLinks = [
    { label: 'Berita', href: beritaIndex() },
    { label: 'Pengumuman', href: pengumumanIndex() },
    { label: 'Agenda', href: agenda() },
    { label: 'Galeri', href: galeri() },
    { label: 'Survei Layanan', href: surveyIndex.url() },
    { label: 'Kritik & Saran', href: feedbackShow() },
];

const collagePhotos = [
    'sma-1.jpg',
    'smp-3.jpeg',
    'sd-5.jpg',
    'sd-1.jpg',
    'smp-1.jpeg',
    'sd-3.jpg',
];

function Watermark() {
    return (
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
            {/* Foto-foto sekolah sebagai mosaic samar di sisi kanan */}
            <div className="absolute top-0 right-0 hidden h-full w-[26rem] lg:block">
                <div className="grid h-full grid-cols-2 gap-3 opacity-[0.14]">
                    {collagePhotos.slice(0, 4).map((photo) => (
                        <div
                            key={photo}
                            className="overflow-hidden bg-bone grayscale"
                        >
                            <img
                                src={`/images/portal/${photo}`}
                                alt=""
                                loading="lazy"
                                className="size-full object-cover"
                            />
                        </div>
                    ))}
                </div>
                {/* Fade tepi supaya menyatu ke latar, kiri dan atas */}
                <div className="absolute inset-0 bg-gradient-to-r from-forest-deep via-forest-deep/80 to-forest-deep/20" />
                <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-forest-deep to-transparent" />
                <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-forest-deep to-transparent" />
            </div>

            {/* Cahaya lembut */}
            <div className="absolute -top-40 -left-20 size-[32rem] rounded-full bg-brass/[0.07] blur-3xl" />
            <div className="absolute -bottom-48 left-1/3 size-[28rem] rounded-full bg-moss/20 blur-3xl" />
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brass/25 to-transparent" />
        </div>
    );
}

export function SiteFooter() {
    const { portalUnits: units, contact: contactInfo } = usePage().props;
    const scope = useRef<HTMLElement>(null);

    useReveal(scope);

    return (
        <footer
            ref={scope}
            className="relative overflow-hidden bg-forest-deep text-bone"
        >
            <Watermark />

            <div className="relative mx-auto max-w-6xl px-5 pt-16 pb-10 md:pt-20">
                <div className="grid gap-12 lg:grid-cols-[1.1fr_1.4fr]">
                    <div data-reveal>
                        <p className="font-display text-4xl leading-none tracking-tight md:text-6xl">
                            Putra Harapan
                        </p>
                        <p className="mt-5 max-w-md text-sm leading-relaxed text-bone/70">
                            {yayasan.intro}
                        </p>
                        <a
                            href={contactInfo.ppdb_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-8 inline-flex items-center gap-2 rounded-full bg-brass px-5 py-3 text-sm font-medium text-ink transition-colors hover:bg-bone"
                        >
                            Penerimaan Murid Baru 2027/2028
                            <ArrowUpRight
                                className="size-4"
                                aria-hidden="true"
                            />
                        </a>
                    </div>

                    <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
                        <div data-reveal>
                            <p className="text-sm font-medium text-bone">
                                Jelajahi
                            </p>
                            <ul className="mt-4 space-y-3 text-sm text-bone/65">
                                <li>
                                    <Link
                                        href={home()}
                                        className="transition-colors hover:text-bone"
                                    >
                                        Beranda
                                    </Link>
                                </li>
                                {profilLinks.map((item) => (
                                    <li key={item.label}>
                                        <Link
                                            href={item.href}
                                            className="transition-colors hover:text-bone"
                                        >
                                            {item.label}
                                        </Link>
                                    </li>
                                ))}
                                {informasiLinks.map((item) => (
                                    <li key={item.label}>
                                        <Link
                                            href={item.href}
                                            className="transition-colors hover:text-bone"
                                        >
                                            {item.label}
                                        </Link>
                                    </li>
                                ))}
                                <li>
                                    <Link
                                        href={contact()}
                                        className="transition-colors hover:text-bone"
                                    >
                                        Kontak
                                    </Link>
                                </li>
                            </ul>
                        </div>

                        <div data-reveal>
                            <p className="text-sm font-medium text-bone">
                                Jenjang
                            </p>
                            <ul className="mt-4 space-y-3 text-sm text-bone/65">
                                {units.map((unit) => (
                                    <li key={unit.slug}>
                                        <Link
                                            href={`${unitsPage().url}#${unit.slug}`}
                                            className="inline-flex items-center gap-1 transition-colors hover:text-bone"
                                        >
                                            {unit.level}
                                            <ArrowUpRight
                                                className="size-3.5"
                                                aria-hidden="true"
                                            />
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div data-reveal>
                            <p className="text-sm font-medium text-bone">
                                Kantor yayasan
                            </p>
                            <address className="mt-4 space-y-3 text-sm leading-relaxed text-bone/65 not-italic">
                                <p>{contactInfo.office}</p>
                                <p>
                                    <a
                                        href={`tel:${contactInfo.ppdb_phone.replace(/\D/g, '')}`}
                                        className="transition-colors hover:text-bone"
                                    >
                                        {contactInfo.ppdb_phone}
                                    </a>
                                    <span className="block text-bone/40">
                                        Panitia PPDB
                                    </span>
                                </p>
                                <p>
                                    <a
                                        href={`mailto:${contactInfo.email}`}
                                        className="transition-colors hover:text-bone"
                                    >
                                        {contactInfo.email.split('@')[0]}
                                        <wbr />@
                                        {contactInfo.email.split('@')[1]}
                                    </a>
                                </p>
                            </address>
                        </div>
                    </div>
                </div>

                <div className="mt-16 flex flex-col gap-3 border-t border-bone/10 pt-6 text-sm text-bone/55 sm:flex-row sm:items-center sm:justify-between">
                    <p>
                        © {new Date().getFullYear()} {yayasan.name}
                    </p>
                    <p>{contactInfo.region}</p>
                </div>
            </div>
        </footer>
    );
}

import { Link } from '@inertiajs/react';
import { ArrowUpRight } from 'lucide-react';
import { useRef } from 'react';
import { ppdbUrl, units, yayasan } from '@/data/portal';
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
];

function Watermark() {
    return (
        <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
        >
            <svg
                className="absolute -top-16 -right-24 size-[28rem] text-brass/10"
                viewBox="0 0 200 200"
                fill="none"
            >
                <pattern
                    id="footer-motif"
                    width="40"
                    height="40"
                    patternUnits="userSpaceOnUse"
                    patternTransform="rotate(45)"
                >
                    <path
                        d="M20 0 L40 20 L20 40 L0 20 Z"
                        stroke="currentColor"
                        strokeWidth="1"
                    />
                    <circle cx="20" cy="20" r="3" fill="currentColor" />
                </pattern>
                <rect width="200" height="200" fill="url(#footer-motif)" />
            </svg>
            <div className="absolute -bottom-32 -left-32 size-[34rem] rounded-full border border-bone/10" />
            <div className="absolute -bottom-20 -left-20 size-[24rem] rounded-full border border-bone/[0.06]" />
            <div className="absolute top-0 right-0 h-full w-px bg-gradient-to-b from-transparent via-bone/10 to-transparent" />
        </div>
    );
}

export function SiteFooter() {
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
                            href={ppdbUrl}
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
                                        <a
                                            href={unit.website}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-1 transition-colors hover:text-bone"
                                        >
                                            {unit.level}
                                            <ArrowUpRight
                                                className="size-3.5"
                                                aria-hidden="true"
                                            />
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div data-reveal>
                            <p className="text-sm font-medium text-bone">
                                Kantor yayasan
                            </p>
                            <address className="mt-4 space-y-3 text-sm leading-relaxed text-bone/65 not-italic">
                                <p>{yayasan.office}</p>
                                <p>
                                    <a
                                        href={`tel:${yayasan.ppdbPhone.replace(/\D/g, '')}`}
                                        className="transition-colors hover:text-bone"
                                    >
                                        {yayasan.ppdbPhone}
                                    </a>
                                    <span className="block text-bone/40">
                                        Panitia PPDB
                                    </span>
                                </p>
                                <p>
                                    <a
                                        href={`mailto:${yayasan.email}`}
                                        className="transition-colors hover:text-bone"
                                    >
                                        {yayasan.email.split('@')[0]}
                                        <wbr />@{yayasan.email.split('@')[1]}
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
                    <p>{yayasan.region}</p>
                </div>
            </div>
        </footer>
    );
}

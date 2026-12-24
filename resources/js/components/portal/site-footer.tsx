import { Link, usePage } from '@inertiajs/react';
import { ArrowUpRight } from 'lucide-react';
import { useRef } from 'react';
import { crossPath, starPath } from '@/components/portal/tile-wall';
import { ppdb, whatsappUrl, yayasan } from '@/data/portal';
import { useReveal } from '@/lib/gsap';
import { isGroup, navEntries, type NavLink } from '@/lib/portal-nav';
import { buttonAccent, container } from '@/lib/portal-ui';
import { cn } from '@/lib/utils';
import { units as unitsPage } from '@/routes/public';

/** Wide enough for very large screens; the SVG crops what does not fit. */
const FRIEZE_COLUMNS = 40;

const friezeStars = [
    'fill-kunyit',
    'fill-laut',
    'fill-delima',
    'fill-langit',
    'fill-kunyit-tua',
    'fill-white',
];

const linkClass =
    'text-base decoration-kunyit decoration-2 underline-offset-[6px] hover:underline';

/** Menu groups, with the two stand-alone pages placed where they fit best. */
const footerGroups = navEntries.filter(isGroup).map((group) => {
    const pages = navEntries.filter(
        (entry): entry is NavLink => !isGroup(entry),
    );
    const isFirst = group.label === 'Profil';
    const isLast = group.label === 'Layanan';

    return {
        label: group.label,
        items: [
            ...pages.filter((page) => isFirst && page.match === '/'),
            ...group.items,
            ...pages.filter((page) => isLast && page.match !== '/'),
        ],
    };
});

export function SiteFooter() {
    const { portalUnits: units, contact } = usePage().props;
    const scope = useRef<HTMLElement>(null);

    useReveal(scope);

    return (
        <footer ref={scope} className="overflow-hidden bg-nila text-white">
            <TileFrieze />

            <div className={cn(container, 'pt-14 md:pt-20')}>
                <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[1.15fr_1fr]">
                    <div data-reveal>
                        <h2 className="font-kufi text-[clamp(2rem,4.2vw,3.5rem)] leading-[1.1] font-bold tracking-tight text-balance">
                            Mampir atau tanya dulu, silakan.
                        </h2>
                        <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/90">
                            {yayasan.intro}
                        </p>
                        <a
                            href={contact.ppdb_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={cn(buttonAccent, 'mt-8')}
                        >
                            Daftar PPDB {ppdb.year}
                            <ArrowUpRight
                                className="size-4"
                                aria-hidden="true"
                            />
                        </a>
                    </div>

                    <address
                        data-reveal
                        className="border-t-2 border-white not-italic"
                    >
                        <ContactItem
                            label="WhatsApp panitia PPDB"
                            href={whatsappUrl(contact.ppdb_phone)}
                            isExternal
                        >
                            {contact.ppdb_phone}
                        </ContactItem>
                        <ContactItem
                            label="Telepon kantor"
                            href={`tel:${contact.phone.replace(/\D/g, '')}`}
                        >
                            {contact.phone}
                        </ContactItem>
                        <ContactItem
                            label="Email"
                            href={`mailto:${contact.email}`}
                        >
                            {contact.email.split('@')[0]}
                            <wbr />@{contact.email.split('@')[1]}
                        </ContactItem>
                        <ContactItem
                            label={`Kantor, buka ${contact.hours}`}
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contact.map_query)}`}
                            isExternal
                        >
                            {contact.office}
                        </ContactItem>
                    </address>
                </div>

                <nav
                    aria-label="Navigasi footer"
                    className="mt-16 grid grid-cols-2 gap-x-8 gap-y-10 md:mt-20 md:grid-cols-4"
                >
                    {footerGroups.map((group) => (
                        <div key={group.label}>
                            <h3 className="font-kufi text-lg font-bold">
                                {group.label}
                            </h3>
                            <ul className="mt-4 space-y-3">
                                {group.items.map((item) => (
                                    <li key={item.label}>
                                        <Link
                                            href={item.href}
                                            className={linkClass}
                                        >
                                            {item.label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                    {units.length > 0 && (
                        <div>
                            <h3 className="font-kufi text-lg font-bold">
                                Jenjang
                            </h3>
                            <ul className="mt-4 grid grid-cols-2 gap-3">
                                {units.map((unit) => (
                                    <li key={unit.slug}>
                                        <Link
                                            href={`${unitsPage().url}#${unit.slug}`}
                                            aria-label={unit.name}
                                            className={linkClass}
                                        >
                                            {unit.level}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </nav>

                <div className="mt-16 flex flex-wrap justify-between gap-x-8 gap-y-2 border-t border-white/30 pt-6 text-[15px]">
                    <p>
                        © {new Date().getFullYear()} {yayasan.name}
                    </p>
                    <p>{contact.region}</p>
                </div>
            </div>

            {/* Nama besar yang terpotong di tepi bawah halaman. */}
            <p
                aria-hidden="true"
                className="mt-8 -mb-[0.2em] text-center font-kufi text-[13.2vw] leading-none font-bold tracking-tighter whitespace-nowrap text-laut select-none"
            >
                Putra Harapan
            </p>
        </footer>
    );
}

function ContactItem({
    label,
    href,
    isExternal = false,
    children,
}: {
    label: string;
    href: string;
    isExternal?: boolean;
    children: React.ReactNode;
}) {
    return (
        <a
            href={href}
            {...(isExternal && {
                target: '_blank',
                rel: 'noopener noreferrer',
            })}
            className="group flex items-center justify-between gap-6 border-b border-white/30 py-5"
        >
            <span className="min-w-0">
                <span className="block text-[15px] text-white/90">{label}</span>
                <span className="mt-1 block font-kufi text-lg leading-snug font-bold decoration-kunyit decoration-2 underline-offset-[6px] group-hover:underline md:text-xl">
                    {children}
                </span>
            </span>
            <ArrowUpRight
                className="size-6 shrink-0 text-kunyit transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
                aria-hidden="true"
            />
        </a>
    );
}

/** One row of star-and-cross tiles along the top edge of the footer. */
function TileFrieze() {
    const columns = Array.from({ length: FRIEZE_COLUMNS }, (_, i) => i);

    return (
        <svg
            aria-hidden="true"
            viewBox={`0 0 ${FRIEZE_COLUMNS * 100} 100`}
            preserveAspectRatio="xMidYMid slice"
            className="block h-20 w-full md:h-28"
        >
            {columns.map((column) => (
                <g key={column}>
                    <path
                        d={`${crossPath(column, 0)}${crossPath(column, 1)}`}
                        className="fill-white/12"
                    />
                    <path
                        d={starPath(column, 0)}
                        className={friezeStars[column % friezeStars.length]}
                    />
                </g>
            ))}
        </svg>
    );
}

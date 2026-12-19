import { Link, usePage } from '@inertiajs/react';
import { ChevronDown, Menu, Phone } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import {
    Sheet,
    SheetContent,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { gsap, prefersReducedMotion } from '@/lib/gsap';
import { cn } from '@/lib/utils';
import { home } from '@/routes';
import { index as beritaIndex } from '@/routes/public/berita';
import { index as pengumumanIndex } from '@/routes/public/pengumuman';
import { show as feedbackShow } from '@/routes/public/feedback';
import { index as surveyIndex } from '@/actions/App/Http/Controllers/Public/SurveyController';
import {
    agenda,
    contact,
    galeri,
    profil,
    program,
    units as unitsPage,
} from '@/routes/public';

type NavHref = ReturnType<typeof home>;
type NavLink = { label: string; href: NavHref; match: string };
type NavGroup = { label: string; items: NavLink[] };
type NavEntry = NavLink | NavGroup;

const isGroup = (entry: NavEntry): entry is NavGroup => 'items' in entry;

const navEntries: NavEntry[] = [
    { label: 'Beranda', href: home(), match: '/' },
    {
        label: 'Profil',
        items: [
            {
                label: 'Tentang Yayasan',
                href: profil(),
                match: '/profil',
            },
            {
                label: 'Jenjang Pendidikan',
                href: unitsPage(),
                match: '/unit-pendidikan',
            },
            { label: 'Program', href: program(), match: '/program' },
        ],
    },
    {
        label: 'Informasi',
        items: [
            { label: 'Berita', href: beritaIndex(), match: '/berita' },
            {
                label: 'Pengumuman',
                href: pengumumanIndex(),
                match: '/pengumuman',
            },
            { label: 'Agenda', href: agenda(), match: '/agenda' },
            { label: 'Galeri', href: galeri(), match: '/galeri' },
        ],
    },
    {
        label: 'Layanan',
        items: [
            {
                label: 'Survei Layanan',
                href: surveyIndex(),
                match: '/survei',
            },
            {
                label: 'Kritik & Saran',
                href: feedbackShow(),
                match: '/masukan',
            },
        ],
    },
    { label: 'Kontak', href: contact(), match: '/kontak' },
];

function Wordmark() {
    return (
        <Link href={home()} className="group flex items-center gap-3">
            <img
                src="/img/logo-yayasan.jpg"
                alt="Logo Yayasan Putra Harapan"
                className="size-10 rounded-full object-contain"
            />
            <span className="flex flex-col leading-tight">
                <span className="font-display text-xl font-medium tracking-tight">
                    Putra Harapan
                </span>
                <span className="text-[13px] text-ink/60">
                    Yayasan Pendidikan Islam · Purwokerto
                </span>
            </span>
        </Link>
    );
}

function NavDropdown({
    group,
    isActive,
    isItemActive,
}: {
    group: NavGroup;
    isActive: boolean;
    isItemActive: (match: string) => boolean;
}) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const menuId = useId();

    useEffect(() => {
        if (!open) {
            return;
        }

        const onClick = (event: MouseEvent) => {
            if (!ref.current?.contains(event.target as Node)) {
                setOpen(false);
            }
        };

        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpen(false);
            }
        };

        document.addEventListener('mousedown', onClick);
        document.addEventListener('keydown', onKey);

        return () => {
            document.removeEventListener('mousedown', onClick);
            document.removeEventListener('keydown', onKey);
        };
    }, [open]);

    const scheduleClose = () => {
        closeTimer.current = setTimeout(() => setOpen(false), 120);
    };

    const cancelClose = () => {
        if (closeTimer.current) {
            clearTimeout(closeTimer.current);
        }
    };

    return (
        <div
            ref={ref}
            className="relative"
            onMouseEnter={() => {
                cancelClose();
                setOpen(true);
            }}
            onMouseLeave={scheduleClose}
        >
            <button
                type="button"
                data-nav-item
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={menuId}
                onClick={() => setOpen(true)}
                className={cn(
                    'relative flex items-center gap-1 py-2 text-sm text-ink/70 transition-colors hover:text-ink',
                    isActive &&
                        'font-medium text-ink after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-brass',
                )}
            >
                {group.label}
                <ChevronDown
                    className={cn(
                        'size-4 transition-transform duration-200',
                        open && 'rotate-180',
                    )}
                    aria-hidden="true"
                />
            </button>

            <div
                id={menuId}
                role="menu"
                className={cn(
                    'absolute top-full left-1/2 z-50 w-64 -translate-x-1/2 pt-3 transition-all duration-200',
                    open
                        ? 'visible translate-y-0 opacity-100'
                        : 'invisible -translate-y-1 opacity-0',
                )}
            >
                <div className="overflow-hidden rounded-2xl border border-line bg-bone p-2 shadow-[0_18px_48px_-24px_rgba(11,58,107,0.45)] ring-1 ring-ink/5">
                    {group.items.map((item) => (
                        <Link
                            key={item.label}
                            href={item.href}
                            role="menuitem"
                            onClick={() => setOpen(false)}
                            aria-current={
                                isItemActive(item.match) ? 'page' : undefined
                            }
                            className={cn(
                                'flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm transition-colors',
                                isItemActive(item.match)
                                    ? 'bg-forest/10 font-medium text-forest-deep'
                                    : 'text-ink/75 hover:bg-sand/60 hover:text-ink',
                            )}
                        >
                            {item.label}
                            {isItemActive(item.match) && (
                                <span className="size-1.5 rounded-full bg-brass" />
                            )}
                        </Link>
                    ))}
                </div>
            </div>
        </div>
    );
}

export function SiteHeader() {
    const { url, props } = usePage();
    const { contact } = props;
    const [open, setOpen] = useState(false);
    const count = useRef(0);

    const isActive = (match: string) =>
        match === '/' ? url === '/' : url.startsWith(match);

    const groupActive = (group: NavGroup) =>
        group.items.some((item) => isActive(item.match));

    // "Mengambang" saat discroll: bayangan tipis + border menyusut.
    useEffect(() => {
        const header = document.getElementById('portal-header');

        if (!header || prefersReducedMotion()) {
            return;
        }

        const onScroll = () => {
            header.dataset.scrolled = window.scrollY > 12 ? 'true' : 'false';
        };

        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });

        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    // Stagger nav links sekali saat mount.
    useEffect(() => {
        if (prefersReducedMotion()) {
            return;
        }

        const links = document.querySelectorAll('[data-nav-item]');

        gsap.from(links, {
            y: -8,
            opacity: 0,
            duration: 0.5,
            ease: 'power2.out',
            stagger: 0.05,
            delay: 0.1 + count.current++ * 0.0001,
        });
    }, []);

    return (
        <header
            id="portal-header"
            data-scrolled="false"
            className="sticky top-0 z-40 bg-bone transition-shadow data-[scrolled=true]:shadow-[0_6px_24px_-12px_rgba(11,58,107,0.25)]"
        >
            <div className="mx-auto flex h-[74px] max-w-6xl items-center justify-between gap-6 px-5">
                <Wordmark />

                <nav
                    aria-label="Navigasi utama"
                    className="hidden items-center gap-7 lg:flex"
                >
                    {navEntries.map((entry) =>
                        isGroup(entry) ? (
                            <NavDropdown
                                key={entry.label}
                                group={entry}
                                isActive={groupActive(entry)}
                                isItemActive={isActive}
                            />
                        ) : (
                            <Link
                                key={entry.label}
                                data-nav-item
                                href={entry.href}
                                aria-current={
                                    isActive(entry.match) ? 'page' : undefined
                                }
                                className={cn(
                                    'relative py-2 text-sm text-ink/70 transition-colors hover:text-ink',
                                    isActive(entry.match) &&
                                        'font-medium text-ink after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-brass',
                                )}
                            >
                                {entry.label}
                            </Link>
                        ),
                    )}
                </nav>

                <div className="hidden items-center gap-4 lg:flex">
                    <a
                        href={`tel:${contact.ppdb_phone.replace(/\D/g, '')}`}
                        className="flex items-center gap-2 text-sm text-ink/70 transition-colors hover:text-ink"
                    >
                        <Phone className="size-4" aria-hidden="true" />
                        {contact.ppdb_phone}
                    </a>
                    <a
                        href={contact.ppdb_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-full bg-forest px-4 py-2.5 text-sm font-medium text-bone transition-colors hover:bg-forest-deep"
                    >
                        Daftar PPDB
                    </a>
                </div>

                <div className="flex items-center gap-2 lg:hidden">
                    <a
                        href={contact.ppdb_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-full bg-forest px-3 py-2 text-sm font-medium text-bone"
                    >
                        PPDB
                    </a>
                    <Sheet open={open} onOpenChange={setOpen}>
                        <SheetTrigger
                            aria-label="Buka menu"
                            className="grid size-10 place-items-center rounded-full border border-line text-ink"
                        >
                            <Menu className="size-5" aria-hidden="true" />
                        </SheetTrigger>
                        <SheetContent
                            side="right"
                            className="w-[min(88vw,360px)] border-line bg-bone p-0"
                        >
                            <SheetTitle className="sr-only">
                                Navigasi utama
                            </SheetTitle>
                            <div className="flex h-full flex-col overflow-y-auto p-6">
                                <Wordmark />
                                <nav
                                    aria-label="Navigasi seluler"
                                    className="mt-10 flex flex-col gap-6"
                                >
                                    {navEntries.map((entry) =>
                                        isGroup(entry) ? (
                                            <div key={entry.label}>
                                                <p className="text-xs font-medium tracking-wide text-ink/40 uppercase">
                                                    {entry.label}
                                                </p>
                                                <div className="mt-2 flex flex-col">
                                                    {entry.items.map((item) => (
                                                        <Link
                                                            key={item.label}
                                                            href={item.href}
                                                            onClick={() =>
                                                                setOpen(false)
                                                            }
                                                            aria-current={
                                                                isActive(
                                                                    item.match,
                                                                )
                                                                    ? 'page'
                                                                    : undefined
                                                            }
                                                            className={cn(
                                                                'border-b border-line py-3 font-display text-xl transition-colors hover:text-moss',
                                                                isActive(
                                                                    item.match,
                                                                )
                                                                    ? 'text-forest-deep'
                                                                    : 'text-ink',
                                                            )}
                                                        >
                                                            {item.label}
                                                        </Link>
                                                    ))}
                                                </div>
                                            </div>
                                        ) : (
                                            <Link
                                                key={entry.label}
                                                href={entry.href}
                                                onClick={() => setOpen(false)}
                                                aria-current={
                                                    isActive(entry.match)
                                                        ? 'page'
                                                        : undefined
                                                }
                                                className={cn(
                                                    'border-b border-line py-3 font-display text-xl transition-colors hover:text-moss',
                                                    isActive(entry.match)
                                                        ? 'text-forest-deep'
                                                        : 'text-ink',
                                                )}
                                            >
                                                {entry.label}
                                            </Link>
                                        ),
                                    )}
                                </nav>
                                <div className="mt-auto space-y-2 pt-10 text-sm text-ink/70">
                                    <a
                                        href={`tel:${contact.ppdb_phone.replace(/\D/g, '')}`}
                                        className="block"
                                    >
                                        Panitia PPDB · {contact.ppdb_phone}
                                    </a>
                                    <a
                                        href={`mailto:${contact.email}`}
                                        className="block break-all"
                                    >
                                        {contact.email}
                                    </a>
                                </div>
                            </div>
                        </SheetContent>
                    </Sheet>
                </div>
            </div>
        </header>
    );
}

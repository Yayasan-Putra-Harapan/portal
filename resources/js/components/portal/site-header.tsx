import type { PortalUnit } from '@/types/portal';
import { Link, usePage } from '@inertiajs/react';
import { ArrowUpRight, ChevronDown, Menu, Phone, Search } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import {
    Sheet,
    SheetContent,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import {
    isGroup,
    navEntries,
    type NavGroup,
    type NavLink,
} from '@/lib/portal-nav';
import { container } from '@/lib/portal-ui';
import { home } from '@/routes';
import { search, units as unitsPage } from '@/routes/public';
import { pageTone, toneClasses, type PageTone } from '@/lib/page-tone';
import { unitTone } from '@/lib/unit-tone';
import { cn } from '@/lib/utils';

/** Colours that depend on what the header currently sits on. */
type HeaderTone = PageTone | 'putih';

const markerTones: Record<HeaderTone, string> = {
    putih: 'after:bg-laut',
    laut: 'after:bg-kunyit',
    nila: 'after:bg-kunyit',
    delima: 'after:bg-kunyit',
    kunyit: 'after:bg-nila',
    langit: 'after:bg-nila',
};

function navItemClass(isActive: boolean, tone: HeaderTone): string {
    return cn(
        'relative flex items-center gap-1 py-2 text-base font-medium after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:origin-left after:scale-x-0 after:rounded-full after:transition-transform after:duration-300 hover:after:scale-x-100 motion-reduce:after:transition-none',
        markerTones[tone],
        isActive && 'font-semibold after:scale-x-100',
    );
}

function Wordmark() {
    return (
        <Link
            href={home()}
            className="group flex shrink-0 items-center gap-2.5 whitespace-nowrap sm:gap-3"
        >
            <img
                src="/img/logo-yayasan.jpg"
                alt="Logo Yayasan Putra Harapan"
                className="khatam size-11 object-contain transition-transform duration-500 group-hover:rotate-45 motion-reduce:transition-none sm:size-12"
            />
            <span className="flex flex-col leading-tight">
                <span className="font-kufi text-base font-bold tracking-tight sm:text-lg">
                    Putra Harapan
                </span>
                <span className="text-[13px] max-sm:hidden">
                    Yayasan Pendidikan Islam
                </span>
            </span>
        </Link>
    );
}

/** The units as a small set of star tiles, each linking to its section. */
function UnitStars({
    units,
    onNavigate,
}: {
    units: PortalUnit[];
    onNavigate: () => void;
}) {
    return (
        <ul className="grid grid-cols-3 gap-1">
            {units.map((unit) => (
                <li key={unit.slug}>
                    <Link
                        href={`${unitsPage().url}#${unit.slug}`}
                        onClick={onNavigate}
                        aria-label={`${unit.name}, ${unit.ages}`}
                        className={cn(
                            'khatam group grid aspect-square place-content-center text-center transition-transform duration-300 ease-out hover:scale-[1.06] focus-visible:scale-[1.06] motion-reduce:transition-none',
                            unitTone(unit.slug),
                        )}
                    >
                        <span className="font-kufi text-lg leading-none font-bold decoration-2 underline-offset-4 group-hover:underline group-focus-visible:underline">
                            {unit.level}
                        </span>
                        <span className="mt-1 text-[13px] leading-none">
                            {unit.ages.replace(/\s*tahun$/, ' th')}
                        </span>
                    </Link>
                </li>
            ))}
        </ul>
    );
}

function NavDropdown({
    group,
    units,
    tone,
    isActive,
    isItemActive,
}: {
    group: NavGroup;
    units: PortalUnit[];
    tone: HeaderTone;
    isActive: boolean;
    isItemActive: (match: string) => boolean;
}) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const panelId = useId();
    const showsUnits = group.showsUnits === true && units.length > 0;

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
                ref.current?.querySelector('button')?.focus();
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
        closeTimer.current = setTimeout(() => setOpen(false), 150);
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
            onBlur={(event) => {
                if (
                    event.relatedTarget &&
                    !event.currentTarget.contains(event.relatedTarget)
                ) {
                    setOpen(false);
                }
            }}
        >
            <button
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                // Hover already opened the panel for a mouse; only a keyboard
                // press (detail 0) toggles it.
                onClick={(event) =>
                    setOpen((current) => (event.detail === 0 ? !current : true))
                }
                className={navItemClass(isActive || open, tone)}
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
                id={panelId}
                className={cn(
                    'absolute top-full left-1/2 z-50 -translate-x-1/2 pt-4 transition-all duration-200 motion-reduce:transition-none',
                    showsUnits ? 'w-[43rem]' : 'w-64',
                    open
                        ? 'visible translate-y-0 opacity-100'
                        : 'invisible -translate-y-2 opacity-0',
                )}
            >
                <div
                    className={cn(
                        'overflow-hidden rounded-2xl bg-white text-nila shadow-[0_24px_60px_-20px_rgba(10,35,80,0.55)]',
                        showsUnits && 'grid grid-cols-[1fr_19rem]',
                    )}
                >
                    <ul className="p-3">
                        {group.items.map((item) => {
                            const isCurrent = isItemActive(item.match);

                            return (
                                <li key={item.label}>
                                    <Link
                                        href={item.href}
                                        onClick={() => setOpen(false)}
                                        aria-current={
                                            isCurrent ? 'page' : undefined
                                        }
                                        className={cn(
                                            'flex items-start gap-3 rounded-xl px-4 py-3 transition-colors hover:bg-awan',
                                            showsUnits && 'py-4',
                                        )}
                                    >
                                        <span
                                            aria-hidden="true"
                                            className={cn(
                                                'khatam mt-1.5 size-3.5 shrink-0',
                                                isCurrent
                                                    ? 'bg-kunyit-tua'
                                                    : 'bg-abu',
                                            )}
                                        />
                                        <span>
                                            <span
                                                className={cn(
                                                    'block leading-snug',
                                                    showsUnits
                                                        ? 'font-kufi text-lg font-bold'
                                                        : 'text-base font-semibold',
                                                )}
                                            >
                                                {item.label}
                                            </span>
                                            {item.description && (
                                                <span className="mt-1 block text-[15px] leading-snug text-nila/80">
                                                    {item.description}
                                                </span>
                                            )}
                                        </span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                    {showsUnits && (
                        <div className="flex flex-col justify-center bg-langit p-4">
                            <UnitStars
                                units={units}
                                onNavigate={() => setOpen(false)}
                            />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

function MobileMenu({
    units,
    isActive,
}: {
    units: PortalUnit[];
    isActive: (match: string) => boolean;
}) {
    const { contact } = usePage().props;
    const [open, setOpen] = useState(false);
    const close = () => setOpen(false);

    const renderLink = (item: NavLink) => (
        <li key={item.label}>
            <Link
                href={item.href}
                onClick={close}
                aria-current={isActive(item.match) ? 'page' : undefined}
                className="flex items-center gap-3 py-2 font-kufi text-2xl leading-tight font-bold aria-[current=page]:text-kunyit"
            >
                {item.label}
                {isActive(item.match) && (
                    <span
                        aria-hidden="true"
                        className="khatam size-4 bg-kunyit"
                    />
                )}
            </Link>
        </li>
    );

    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
                aria-label="Buka menu"
                className="grid size-11 place-items-center rounded-xl border-2 border-current"
            >
                <Menu className="size-5" aria-hidden="true" />
            </SheetTrigger>
            <SheetContent
                side="right"
                aria-describedby={undefined}
                className="w-full border-0 bg-laut p-0 text-white sm:max-w-md [&>button]:top-5 [&>button]:right-5 [&>button]:grid [&>button]:size-11 [&>button]:place-items-center [&>button]:rounded-xl [&>button]:border-2 [&>button]:border-white [&>button]:opacity-100 [&>button_svg]:size-5"
            >
                <SheetTitle className="sr-only">Navigasi utama</SheetTitle>
                <div className="flex h-full flex-col">
                    <div className="px-5 pt-4 pb-3">
                        <Wordmark />
                    </div>
                    <div className="flex-1 overflow-y-auto px-5 pb-8">
                        <Link
                            href={search()}
                            onClick={close}
                            className="mt-4 flex items-center gap-3 rounded-xl border-2 border-white px-4 py-3 text-base font-semibold"
                        >
                            <Search className="size-5" aria-hidden="true" />
                            Cari di portal
                        </Link>
                        <nav
                            aria-label="Navigasi seluler"
                            className="mt-7 space-y-7"
                        >
                            {navEntries.map((entry) =>
                                isGroup(entry) ? (
                                    <div key={entry.label}>
                                        <p className="border-b border-white/30 pb-2 text-base">
                                            {entry.label}
                                        </p>
                                        <ul className="mt-2">
                                            {entry.items.map(renderLink)}
                                        </ul>
                                        {entry.showsUnits &&
                                            units.length > 0 && (
                                                <div className="mt-4 max-w-[20rem]">
                                                    <UnitStars
                                                        units={units}
                                                        onNavigate={close}
                                                    />
                                                </div>
                                            )}
                                    </div>
                                ) : (
                                    <ul key={entry.label}>
                                        {renderLink(entry)}
                                    </ul>
                                ),
                            )}
                        </nav>
                        <div className="mt-10 space-y-3">
                            <a
                                href={contact.ppdb_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center justify-center gap-2 rounded-xl bg-kunyit px-6 py-4 text-base font-semibold text-nila"
                            >
                                Daftar PPDB
                                <ArrowUpRight
                                    className="size-4"
                                    aria-hidden="true"
                                />
                            </a>
                            <a
                                href={`tel:${contact.ppdb_phone.replace(/\D/g, '')}`}
                                className="flex items-center justify-center gap-2 py-2 text-base font-semibold"
                            >
                                <Phone className="size-4" aria-hidden="true" />
                                {contact.ppdb_phone}
                            </a>
                        </div>
                    </div>
                </div>
            </SheetContent>
        </Sheet>
    );
}

export function SiteHeader() {
    const { url, props } = usePage();
    const { contact, portalUnits: units } = props;
    const [scrolled, setScrolled] = useState(false);

    const isActive = (match: string) =>
        match === '/' ? url.split(/[?#]/)[0] === '/' : url.startsWith(match);

    // Di puncak halaman header menyatu dengan warna hero; setelah digulir
    // latarnya putih.
    const tone: HeaderTone = scrolled ? 'putih' : pageTone(url);
    const ppdbTone =
        tone === 'kunyit'
            ? 'bg-nila text-white hover:bg-laut'
            : 'bg-kunyit text-nila hover:bg-kunyit-muda';

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 12);

        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });

        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    return (
        <header
            id="portal-header"
            className={cn(
                'sticky top-0 z-40 transition-colors duration-300 motion-reduce:transition-none',
                tone === 'putih' ? 'bg-white text-nila' : toneClasses[tone],
                scrolled && 'shadow-[0_6px_24px_-12px_rgba(10,35,80,0.35)]',
            )}
        >
            <div
                className={cn(
                    container,
                    'flex h-[76px] items-center justify-between gap-3 sm:gap-6',
                )}
            >
                <Wordmark />

                <nav
                    aria-label="Navigasi utama"
                    className="hidden items-center gap-6 lg:flex xl:gap-8"
                >
                    {navEntries.map((entry) =>
                        isGroup(entry) ? (
                            <NavDropdown
                                key={entry.label}
                                group={entry}
                                units={units}
                                tone={tone}
                                isActive={entry.items.some((item) =>
                                    isActive(item.match),
                                )}
                                isItemActive={isActive}
                            />
                        ) : (
                            <Link
                                key={entry.label}
                                href={entry.href}
                                aria-current={
                                    isActive(entry.match) ? 'page' : undefined
                                }
                                className={navItemClass(
                                    isActive(entry.match),
                                    tone,
                                )}
                            >
                                {entry.label}
                            </Link>
                        ),
                    )}
                </nav>

                <div className="flex items-center gap-2 lg:gap-6">
                    <Link
                        href={search()}
                        aria-label="Cari di portal"
                        className="grid size-11 place-items-center rounded-xl transition-colors hover:bg-current/10 max-sm:hidden lg:-mr-3"
                    >
                        <Search className="size-5" aria-hidden="true" />
                    </Link>
                    <a
                        href={`tel:${contact.ppdb_phone.replace(/\D/g, '')}`}
                        className="hidden items-center gap-2 text-base font-medium underline-offset-4 hover:underline xl:flex"
                    >
                        <Phone className="size-4" aria-hidden="true" />
                        {contact.ppdb_phone}
                    </a>
                    <a
                        href={contact.ppdb_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn(
                            'rounded-xl px-4 py-3 text-[15px] font-semibold transition-colors lg:px-5 lg:text-base',
                            ppdbTone,
                        )}
                    >
                        <span className="max-lg:hidden">Daftar </span>PPDB
                    </a>
                    <div className="lg:hidden">
                        <MobileMenu units={units} isActive={isActive} />
                    </div>
                </div>
            </div>
        </header>
    );
}

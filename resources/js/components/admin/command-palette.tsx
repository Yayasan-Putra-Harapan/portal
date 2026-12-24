import { router } from '@inertiajs/react';
import {
    CalendarDays,
    GraduationCap,
    Images,
    Landmark,
    LayoutDashboard,
    ListChecks,
    Megaphone,
    MessageCircleQuestion,
    Moon,
    Newspaper,
    Phone,
    Plus,
    School,
    Sparkles,
    Sun,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';
import { useAppearance } from '@/hooks/use-appearance';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes/admin';
import { create as agendaCreate } from '@/routes/admin/agenda';
import { index as agendaIndex } from '@/routes/admin/agenda';
import { create as annCreate } from '@/routes/admin/announcements';
import { index as annIndex } from '@/routes/admin/announcements';
import { index as chatQuestionsIndex } from '@/routes/admin/chat-questions';
import { create as faqCreate, index as faqsIndex } from '@/routes/admin/faqs';
import { index as galleryIndex } from '@/routes/admin/gallery';
import { create as newsCreate } from '@/routes/admin/news';
import { index as newsIndex } from '@/routes/admin/news';
import { edit as kontakEdit } from '@/routes/admin/profil/kontak';
import { edit as jenjangEdit } from '@/routes/admin/profil/jenjang';
import { edit as tentangEdit } from '@/routes/admin/profil/tentang';
import { create as programCreate } from '@/routes/admin/programs';
import { index as programIndex } from '@/routes/admin/programs';
import { index as ragIndex } from '@/routes/admin/rag';

type Command = {
    id: string;
    group: string;
    label: string;
    icon: typeof Newspaper;
    run: () => void;
    hint?: string;
};

export function CommandPalette() {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [active, setActive] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);
    const { resolvedAppearance, updateAppearance } = useAppearance();

    useEffect(() => {
        const openHandler = () => setOpen(true);
        const keyHandler = (event: KeyboardEvent) => {
            if (
                (event.ctrlKey || event.metaKey) &&
                event.key.toLowerCase() === 'k'
            ) {
                event.preventDefault();
                setOpen((value) => !value);
            }
        };

        window.addEventListener('admin:command-open', openHandler);
        window.addEventListener('keydown', keyHandler);

        return () => {
            window.removeEventListener('admin:command-open', openHandler);
            window.removeEventListener('keydown', keyHandler);
        };
    }, []);

    useEffect(() => {
        if (open) {
            setQuery('');
            setActive(0);
            requestAnimationFrame(() => inputRef.current?.focus());
        }
    }, [open]);

    const navigate = (href: string) => {
        setOpen(false);
        router.visit(href);
    };

    const commands = useMemo<Command[]>(() => {
        const go = (
            group: string,
            label: string,
            icon: typeof Newspaper,
            href: string,
        ): Command => ({
            id: `${group}:${label}`,
            group,
            label,
            icon,
            run: () => navigate(href),
        });

        return [
            go('Lompat ke', 'Dasbor', LayoutDashboard, dashboard().url),
            go('Lompat ke', 'Berita', Newspaper, newsIndex().url),
            go('Lompat ke', 'Pengumuman', Megaphone, annIndex().url),
            go('Lompat ke', 'Agenda', CalendarDays, agendaIndex().url),
            go('Lompat ke', 'Tentang Yayasan', Landmark, tentangEdit().url),
            go('Lompat ke', 'Jenjang Pendidikan', School, jenjangEdit().url),
            go('Lompat ke', 'Program', GraduationCap, programIndex().url),
            go('Lompat ke', 'Kontak', Phone, kontakEdit().url),
            go('Lompat ke', 'Galeri', Images, galleryIndex().url),
            go(
                'Lompat ke',
                'Pertanyaan Pengunjung',
                MessageCircleQuestion,
                chatQuestionsIndex().url,
            ),
            go('Lompat ke', 'FAQ Chatbot', ListChecks, faqsIndex().url),
            go('Lompat ke', 'RAG & Indeks', Sparkles, ragIndex().url),
            go('Buat baru', 'Berita', Plus, newsCreate().url),
            go('Buat baru', 'Pengumuman', Plus, annCreate().url),
            go('Buat baru', 'Agenda', Plus, agendaCreate().url),
            go('Buat baru', 'Program', Plus, programCreate().url),
            go('Buat baru', 'FAQ', Plus, faqCreate().url),
            {
                id: 'theme:toggle',
                group: 'Tampilan',
                label:
                    resolvedAppearance === 'dark'
                        ? 'Mode terang'
                        : 'Mode gelap',
                icon: resolvedAppearance === 'dark' ? Sun : Moon,
                hint: 'Tema',
                run: () => {
                    updateAppearance(
                        resolvedAppearance === 'dark' ? 'light' : 'dark',
                    );
                    setOpen(false);
                },
            },
        ];
    }, [resolvedAppearance, updateAppearance]);

    const filtered = useMemo(() => {
        const term = query.trim().toLowerCase();

        if (!term) {
            return commands;
        }

        return commands.filter((command) =>
            command.label.toLowerCase().includes(term),
        );
    }, [commands, query]);

    const grouped = useMemo(() => {
        const map = new Map<string, Command[]>();

        for (const command of filtered) {
            map.set(command.group, [
                ...(map.get(command.group) ?? []),
                command,
            ]);
        }

        return [...map.entries()];
    }, [filtered]);

    const flat = grouped.flatMap(([, items]) => items);

    const handleKey = (event: React.KeyboardEvent) => {
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            setActive((value) => (value + 1) % Math.max(flat.length, 1));
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            setActive(
                (value) => (value - 1 + flat.length) % Math.max(flat.length, 1),
            );
        } else if (event.key === 'Enter') {
            event.preventDefault();
            flat[active]?.run();
        }
    };

    let cursor = -1;

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent
                className="top-[20%] max-w-lg translate-y-0 gap-0 overflow-hidden border-border bg-popover p-0 shadow-2xl sm:max-w-lg [&>button:last-child]:hidden"
                onKeyDown={handleKey}
            >
                <DialogTitle className="sr-only">Pencarian cepat</DialogTitle>
                <DialogDescription className="sr-only">
                    Cari halaman atau jalankan perintah.
                </DialogDescription>

                <div className="flex items-center gap-2 border-b border-border px-4">
                    <span className="text-muted-foreground">
                        <svg
                            className="size-4"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                        >
                            <circle cx="11" cy="11" r="7" />
                            <path d="m21 21-4.3-4.3" />
                        </svg>
                    </span>
                    <input
                        ref={inputRef}
                        value={query}
                        onChange={(event) => {
                            setQuery(event.target.value);
                            setActive(0);
                        }}
                        placeholder="Ketik perintah atau halaman…"
                        className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                    />
                </div>

                <div className="max-h-80 overflow-y-auto p-2">
                    {flat.length === 0 ? (
                        <p className="px-3 py-8 text-center text-sm text-muted-foreground">
                            Tidak ada hasil untuk “{query}”.
                        </p>
                    ) : (
                        grouped.map(([group, items]) => (
                            <div key={group} className="mb-1">
                                <p className="px-2 py-1.5 text-[0.65rem] font-semibold tracking-wide text-muted-foreground uppercase">
                                    {group}
                                </p>
                                {items.map((command) => {
                                    cursor += 1;
                                    const isActive = cursor === active;
                                    const Icon = command.icon;

                                    return (
                                        <button
                                            key={command.id}
                                            type="button"
                                            onMouseEnter={() =>
                                                setActive(flat.indexOf(command))
                                            }
                                            onClick={command.run}
                                            className={cn(
                                                'flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left text-sm transition-colors',
                                                isActive
                                                    ? 'bg-accent text-accent-foreground'
                                                    : 'text-foreground hover:bg-accent/60',
                                            )}
                                        >
                                            <Icon className="size-4 text-muted-foreground" />
                                            <span className="flex-1">
                                                {command.label}
                                            </span>
                                            {command.hint && (
                                                <span className="text-xs text-muted-foreground">
                                                    {command.hint}
                                                </span>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        ))
                    )}
                </div>

                <div className="flex items-center gap-3 border-t border-border px-4 py-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                        <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono">
                            ↑↓
                        </kbd>
                        navigasi
                    </span>
                    <span className="flex items-center gap-1">
                        <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono">
                            ↵
                        </kbd>
                        buka
                    </span>
                    <span className="ml-auto flex items-center gap-1">
                        <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono">
                            esc
                        </kbd>
                        tutup
                    </span>
                </div>
            </DialogContent>
        </Dialog>
    );
}

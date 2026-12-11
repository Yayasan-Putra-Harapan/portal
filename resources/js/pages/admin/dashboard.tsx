import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    ArrowUpRight,
    CalendarDays,
    CheckCircle2,
    CircleDashed,
    FileText,
    GraduationCap,
    Images,
    Info,
    Megaphone,
    Newspaper,
    PenLine,
    Plus,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { dashboard } from '@/routes/admin';
import type { Auth } from '@/types';

type TypeCount = {
    type: string;
    label: string;
    total: number;
    published: number;
    drafts: number;
};

type RecentItem = {
    type: string;
    label: string;
    id: number | null;
    title: string | null;
    is_published: boolean | null;
    updated_at: string | null;
};

type Upcoming = {
    id: number;
    title: string;
    starts_at: string;
    location: string | null;
    unit: string | null;
};

type Props = {
    counts: TypeCount[];
    totals: {
        entries: number;
        published: number;
        drafts: number;
        indexed: number;
    };
    galleryCount: number;
    recent: RecentItem[];
    upcoming: Upcoming[];
};

const typeMeta: Record<
    string,
    { icon: LucideIcon; href: string; createHref: string }
> = {
    news: {
        icon: Newspaper,
        href: '/admin/news',
        createHref: '/admin/news/create',
    },
    announcement: {
        icon: Megaphone,
        href: '/admin/announcements',
        createHref: '/admin/announcements/create',
    },
    agenda: {
        icon: CalendarDays,
        href: '/admin/agenda',
        createHref: '/admin/agenda/create',
    },
    program: {
        icon: GraduationCap,
        href: '/admin/programs',
        createHref: '/admin/programs/create',
    },
    profile: {
        icon: Info,
        href: '/admin/profile',
        createHref: '/admin/profile/create',
    },
};

function greeting(): string {
    const hour = new Date().getHours();

    if (hour < 11) {
        return 'Selamat pagi';
    }

    if (hour < 15) {
        return 'Selamat siang';
    }

    if (hour < 19) {
        return 'Selamat sore';
    }

    return 'Selamat malam';
}

function relative(value: string | null): string {
    if (!value) {
        return 'Belum pernah';
    }

    const then = new Date(value).getTime();
    const diff = Date.now() - then;
    const minutes = Math.round(diff / 60000);

    if (minutes < 1) {
        return 'Baru saja';
    }

    if (minutes < 60) {
        return `${minutes} menit lalu`;
    }

    const hours = Math.round(minutes / 60);

    if (hours < 24) {
        return `${hours} jam lalu`;
    }

    const days = Math.round(hours / 24);

    if (days < 30) {
        return `${days} hari lalu`;
    }

    return new Date(value).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

function eventDate(value: string): {
    day: string;
    month: string;
    full: string;
} {
    const date = new Date(value);

    return {
        day: date.toLocaleDateString('id-ID', { day: '2-digit' }),
        month: date
            .toLocaleDateString('id-ID', { month: 'short' })
            .replace('.', ''),
        full: date.toLocaleDateString('id-ID', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            hour: '2-digit',
            minute: '2-digit',
        }),
    };
}

export default function Dashboard({
    counts,
    totals,
    galleryCount,
    recent,
    upcoming,
}: Props) {
    const { auth } = usePage<{ auth: Auth }>().props;
    const firstName = auth.user.name.split(' ')[0];

    const statCards = [
        {
            label: 'Total konten',
            value: totals.entries,
            hint: 'termasuk galeri',
            icon: FileText,
            tone: 'text-primary',
        },
        {
            label: 'Terbit',
            value: totals.published,
            hint: 'tampil di portal',
            icon: CheckCircle2,
            tone: 'text-emerald-500',
        },
        {
            label: 'Draf',
            value: totals.drafts,
            hint: 'belum terbit',
            icon: PenLine,
            tone: 'text-amber-500',
        },
        {
            label: 'Terindeks AI',
            value: totals.indexed,
            hint: 'siap dijawab chatbot',
            icon: CircleDashed,
            tone: 'text-sky-500',
        },
    ];

    return (
        <>
            <Head title="Dasbor" />

            <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-6 md:px-6 md:py-8">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div className="space-y-1">
                        <p className="text-sm font-medium text-muted-foreground">
                            {greeting()}, {firstName}
                        </p>
                        <h1 className="font-display text-3xl tracking-tight text-foreground">
                            Ringkasan portal
                        </h1>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <Link
                            href={typeMeta.news.createHref}
                            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
                        >
                            <Plus className="size-4" />
                            Tulis berita
                        </Link>
                        <Link
                            href="/admin/gallery/create"
                            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-foreground shadow-xs transition-colors hover:bg-accent"
                        >
                            <Images className="size-4" />
                            Unggah galeri
                        </Link>
                    </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {statCards.map((stat) => (
                        <div
                            key={stat.label}
                            className="rounded-xl border border-border bg-card p-5 shadow-xs"
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-medium text-muted-foreground">
                                    {stat.label}
                                </span>
                                <stat.icon className={`size-5 ${stat.tone}`} />
                            </div>
                            <p className="mt-3 font-display text-3xl text-foreground tabular-nums">
                                {stat.value}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                {stat.hint}
                            </p>
                        </div>
                    ))}
                </div>

                <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
                    <section className="space-y-3">
                        <div className="flex items-center justify-between">
                            <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                                Per jenis konten
                            </h2>
                        </div>

                        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
                            <ul className="divide-y divide-border">
                                {counts.map((count) => {
                                    const meta = typeMeta[count.type];
                                    const Icon = meta?.icon ?? FileText;
                                    const ratio =
                                        count.total === 0
                                            ? 0
                                            : Math.round(
                                                  (count.published /
                                                      count.total) *
                                                      100,
                                              );

                                    return (
                                        <li key={count.type}>
                                            <Link
                                                href={meta?.href ?? '#'}
                                                className="group flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-accent/50"
                                            >
                                                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
                                                    <Icon className="size-5" />
                                                </span>
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <p className="truncate font-medium text-foreground">
                                                            {count.label}
                                                        </p>
                                                        <span className="text-sm text-muted-foreground tabular-nums">
                                                            {count.total}
                                                        </span>
                                                    </div>
                                                    <div className="mt-1.5 flex items-center gap-2">
                                                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                                                            <div
                                                                className="h-full rounded-full bg-primary transition-all"
                                                                style={{
                                                                    width: `${ratio}%`,
                                                                }}
                                                            />
                                                        </div>
                                                        <span className="w-20 shrink-0 text-right text-xs text-muted-foreground">
                                                            {count.published}{' '}
                                                            terbit
                                                        </span>
                                                    </div>
                                                </div>
                                                <ArrowUpRight className="size-4 shrink-0 text-muted-foreground/40 transition-colors group-hover:text-foreground" />
                                            </Link>
                                        </li>
                                    );
                                })}
                                <li>
                                    <Link
                                        href="/admin/gallery"
                                        className="group flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-accent/50"
                                    >
                                        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
                                            <Images className="size-5" />
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate font-medium text-foreground">
                                                Galeri
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {galleryCount} item foto & video
                                            </p>
                                        </div>
                                        <ArrowUpRight className="size-4 shrink-0 text-muted-foreground/40 transition-colors group-hover:text-foreground" />
                                    </Link>
                                </li>
                            </ul>
                        </div>
                    </section>

                    <section className="space-y-3">
                        <div className="flex items-center justify-between">
                            <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                                Agenda mendatang
                            </h2>
                            <Link
                                href="/admin/agenda"
                                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                            >
                                Lihat semua
                                <ArrowRight className="size-3" />
                            </Link>
                        </div>

                        <div className="rounded-xl border border-border bg-card p-2 shadow-xs">
                            {upcoming.length === 0 ? (
                                <p className="px-3 py-8 text-center text-sm text-muted-foreground">
                                    Belum ada agenda mendatang.
                                </p>
                            ) : (
                                <ul className="space-y-1">
                                    {upcoming.map((event) => {
                                        const date = eventDate(event.starts_at);

                                        return (
                                            <li
                                                key={event.id}
                                                className="flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-accent/50"
                                            >
                                                <div className="grid size-11 shrink-0 place-items-center rounded-lg border border-border bg-background leading-none">
                                                    <span className="font-display text-base font-semibold text-foreground">
                                                        {date.day}
                                                    </span>
                                                    <span className="text-[0.6rem] font-medium tracking-wide text-muted-foreground uppercase">
                                                        {date.month}
                                                    </span>
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate text-sm font-medium text-foreground">
                                                        {event.title}
                                                    </p>
                                                    <p className="truncate text-xs text-muted-foreground">
                                                        {event.location ??
                                                            'Lokasi menyusul'}
                                                        {event.unit
                                                            ? ` · ${event.unit}`
                                                            : ''}
                                                    </p>
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </div>
                    </section>
                </div>

                <section className="space-y-3">
                    <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                        Aktivitas terbaru
                    </h2>

                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                        {recent
                            .filter((item) => item.title)
                            .map((item) => {
                                const meta = typeMeta[item.type];

                                return (
                                    <Link
                                        key={item.type}
                                        href={meta?.href ?? '#'}
                                        className="group flex flex-col gap-2 rounded-xl border border-border bg-card p-4 shadow-xs transition-colors hover:border-primary/40"
                                    >
                                        <span className="text-xs font-medium text-muted-foreground">
                                            {item.label}
                                        </span>
                                        <span className="line-clamp-2 text-sm font-medium text-foreground group-hover:text-primary">
                                            {item.title}
                                        </span>
                                        <span className="mt-auto flex items-center justify-between text-xs text-muted-foreground">
                                            {relative(item.updated_at)}
                                            {item.is_published === false && (
                                                <span className="rounded bg-amber-500/10 px-1.5 py-0.5 font-medium text-amber-600 dark:text-amber-400">
                                                    Draf
                                                </span>
                                            )}
                                        </span>
                                    </Link>
                                );
                            })}
                    </div>
                </section>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [{ title: 'Dasbor', href: dashboard() }],
};

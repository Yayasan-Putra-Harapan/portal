import { Head } from '@inertiajs/react';
import { useRef } from 'react';
import { PageHero } from '@/components/portal/page-hero';
import { UnitFilter, type UnitOption } from '@/components/portal/unit-filter';
import { dateParts } from '@/data/portal';
import { useReveal } from '@/lib/gsap';
import { agenda as agendaIndex } from '@/routes/public';

type DbEvent = {
    id: number;
    title: string;
    date: string | null;
    time: string | null;
    location: string | null;
    unit: string | null;
    description: string | null;
};

type AgendaCard = {
    title: string;
    date: string;
    time: string;
    location: string;
    unit: string;
    description: string;
};

function toCards(events: DbEvent[]): AgendaCard[] {
    return events
        .filter((event): event is DbEvent & { date: string } =>
            Boolean(event.date),
        )
        .map((event) => ({
            title: event.title,
            date: event.date,
            time: event.time ?? '',
            location: event.location ?? '',
            unit: event.unit ?? '',
            description: event.description ?? '',
        }));
}

function monthLabel(month: string): string {
    return new Date(`${month}-01T00:00:00`).toLocaleDateString('id-ID', {
        month: 'long',
        year: 'numeric',
    });
}

function AgendaMonths({ items }: { items: AgendaCard[] }) {
    const months = [...new Set(items.map((item) => item.date.slice(0, 7)))];

    return (
        <div className="space-y-14">
            {months.map((month) => (
                <div key={month}>
                    <h3 className="font-display text-2xl leading-none tracking-tight md:text-3xl">
                        {monthLabel(month)}
                    </h3>

                    <ul className="mt-6">
                        {items
                            .filter((item) => item.date.startsWith(month))
                            .map((item) => {
                                const parts = dateParts(item.date);

                                return (
                                    <li
                                        key={`${item.date}-${item.title}`}
                                        data-reveal
                                        className="grid gap-4 py-6 sm:grid-cols-[120px_1fr] sm:gap-10"
                                    >
                                        <time
                                            dateTime={item.date}
                                            className="flex items-baseline gap-2 sm:block"
                                        >
                                            <span className="font-display text-4xl leading-none text-forest">
                                                {parts.day}
                                            </span>
                                            <span className="text-sm text-ink/55 sm:mt-1 sm:block">
                                                {parts.month} {parts.year}
                                            </span>
                                        </time>

                                        <div>
                                            <h4 className="font-display text-xl leading-tight tracking-tight md:text-2xl">
                                                {item.title}
                                            </h4>
                                            <p className="mt-1 text-sm text-ink/60">
                                                {[item.time, item.location]
                                                    .filter(Boolean)
                                                    .join(' · ')}
                                            </p>
                                            {item.description && (
                                                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink/70">
                                                    {item.description}
                                                </p>
                                            )}
                                            {item.unit && (
                                                <p className="mt-2 text-sm text-moss">
                                                    {item.unit}
                                                </p>
                                            )}
                                        </div>
                                    </li>
                                );
                            })}
                    </ul>
                </div>
            ))}
        </div>
    );
}

export default function PublicAgenda({
    events,
    pastEvents = [],
    units = [],
    unitId = null,
}: {
    events: DbEvent[];
    pastEvents?: DbEvent[];
    units?: UnitOption[];
    unitId?: number | null;
}) {
    const scope = useRef<HTMLDivElement>(null);

    useReveal(scope);

    const upcoming = toCards(events);
    const past = toCards(pastEvents);

    return (
        <div ref={scope}>
            <Head title="Agenda">
                <meta
                    name="description"
                    content="Agenda kegiatan Yayasan Putra Harapan Purwokerto: open house, trial class, pertemuan orang tua, dan kegiatan sekolah."
                />
            </Head>

            <PageHero
                title="Agenda yayasan dan unit."
                lead="Kegiatan yang terbuka untuk orang tua, calon siswa, dan masyarakat. Jadwal dapat berubah; konfirmasi melalui panitia bila akan hadir."
            />

            {units.length > 0 && (
                <div className="mx-auto flex max-w-6xl justify-end px-5 pt-10">
                    <UnitFilter
                        units={units}
                        current={unitId}
                        url={agendaIndex.url()}
                    />
                </div>
            )}

            <section className="mx-auto max-w-6xl px-5 py-16 md:py-24">
                <h2 className="font-display text-3xl leading-none tracking-tight md:text-4xl">
                    Agenda mendatang
                </h2>

                <div className="mt-10">
                    {upcoming.length === 0 ? (
                        <p className="text-sm text-ink/60">
                            Belum ada agenda mendatang.
                        </p>
                    ) : (
                        <AgendaMonths items={upcoming} />
                    )}
                </div>

                {past.length > 0 && (
                    <div className="mt-20 border-t border-line pt-16">
                        <h2 className="font-display text-3xl leading-none tracking-tight md:text-4xl">
                            Agenda yang sudah berlangsung
                        </h2>

                        <div className="mt-10 opacity-80">
                            <AgendaMonths items={past} />
                        </div>
                    </div>
                )}
            </section>
        </div>
    );
}

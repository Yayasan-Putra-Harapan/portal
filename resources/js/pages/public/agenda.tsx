import { CalendarPlus } from 'lucide-react';
import { useRef } from 'react';
import { PageHero } from '@/components/portal/page-hero';
import { UnitFilter, type UnitOption } from '@/components/portal/unit-filter';
import { DateTile, EmptyState } from '@/components/portal/portal-blocks';
import { dateParts } from '@/data/portal';
import { useReveal } from '@/lib/gsap';
import { container, heading, textLink } from '@/lib/portal-ui';
import { cn } from '@/lib/utils';
import { agenda as agendaIndex } from '@/routes/public';
import { calendar as agendaCalendar } from '@/routes/public/agenda';

type DbEvent = {
    id: number;
    title: string;
    date: string | null;
    time: string | null;
    location: string | null;
    unit: string | null;
    description: string | null;
    google_calendar_url: string | null;
};

type AgendaCard = {
    id: number;
    title: string;
    date: string;
    time: string;
    location: string;
    unit: string;
    description: string;
    googleCalendarUrl: string | null;
};

function toCards(events: DbEvent[]): AgendaCard[] {
    return events
        .filter((event): event is DbEvent & { date: string } =>
            Boolean(event.date),
        )
        .map((event) => ({
            id: event.id,
            title: event.title,
            date: event.date,
            time: event.time ?? '',
            location: event.location ?? '',
            unit: event.unit ?? '',
            description: event.description ?? '',
            googleCalendarUrl: event.google_calendar_url,
        }));
}

function monthLabel(month: string): string {
    return new Date(`${month}-01T00:00:00`).toLocaleDateString('id-ID', {
        month: 'long',
        year: 'numeric',
    });
}

function CalendarLinks({
    id,
    title,
    googleUrl,
}: {
    id: number;
    title: string;
    googleUrl: string;
}) {
    const linkClass = cn('py-1 text-[15px] font-semibold', textLink);

    return (
        <p className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1">
            <CalendarPlus className="-mr-3 size-5" aria-hidden="true" />
            <a
                href={googleUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Tambah ${title} ke Google Calendar`}
                className={linkClass}
            >
                Google Calendar
            </a>
            <a
                href={agendaCalendar.url(id)}
                aria-label={`Tambah ${title} ke kalender ponsel atau komputer`}
                className={linkClass}
            >
                Kalender lain (.ics)
            </a>
        </p>
    );
}

function AgendaMonths({
    items,
    isPast = false,
}: {
    items: AgendaCard[];
    isPast?: boolean;
}) {
    const months = [...new Set(items.map((item) => item.date.slice(0, 7)))];

    return (
        <div className="space-y-14">
            {months.map((month) => (
                <div
                    key={month}
                    className="grid gap-x-14 gap-y-4 border-t-2 border-nila pt-6 lg:grid-cols-[18rem_1fr]"
                >
                    <h3 className="font-kufi text-2xl leading-tight font-bold lg:sticky lg:top-28 lg:self-start">
                        {monthLabel(month)}
                    </h3>

                    <ul>
                        {items
                            .filter((item) => item.date.startsWith(month))
                            .map((item) => (
                                <li
                                    key={item.id}
                                    id={`agenda-${item.id}`}
                                    data-reveal
                                    className="grid scroll-mt-28 grid-cols-[4.75rem_1fr] gap-5 border-b border-abu py-7 first:pt-0 last:border-b-0 sm:gap-8"
                                >
                                    <DateTile
                                        date={item.date}
                                        className={
                                            isPast ? 'bg-abu' : 'bg-kunyit'
                                        }
                                    />
                                    <div>
                                        <h4 className="font-kufi text-xl leading-snug font-bold md:text-2xl">
                                            {item.title}
                                        </h4>
                                        <p className="mt-2 text-base font-semibold">
                                            {[
                                                dateParts(item.date).weekday,
                                                item.time &&
                                                    `pukul ${item.time}`,
                                                item.location,
                                            ]
                                                .filter(Boolean)
                                                .join(', ')}
                                        </p>
                                        {item.description && (
                                            <p className="mt-2 max-w-2xl text-base leading-relaxed text-nila/85">
                                                {item.description}
                                            </p>
                                        )}
                                        {item.unit && (
                                            <p className="mt-2 text-[15px] font-semibold text-laut">
                                                {item.unit}
                                            </p>
                                        )}
                                        {item.googleCalendarUrl && (
                                            <CalendarLinks
                                                id={item.id}
                                                title={item.title}
                                                googleUrl={
                                                    item.googleCalendarUrl
                                                }
                                            />
                                        )}
                                    </div>
                                </li>
                            ))}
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
            <PageHero
                title="Agenda yayasan dan unit."
                lead="Kegiatan yang terbuka untuk orang tua, calon siswa, dan masyarakat. Jadwal dapat berubah; konfirmasi melalui panitia bila akan hadir."
            />

            <section className={cn(container, 'py-12 md:py-16')}>
                <UnitFilter
                    units={units}
                    current={unitId}
                    url={agendaIndex.url()}
                />

                <h2 className={cn(heading, 'mt-12')}>Agenda mendatang</h2>
                <div className="mt-10">
                    {upcoming.length === 0 ? (
                        <EmptyState>Belum ada agenda mendatang.</EmptyState>
                    ) : (
                        <AgendaMonths items={upcoming} />
                    )}
                </div>
            </section>

            {past.length > 0 && (
                <section className={cn(container, 'pt-8 pb-20 md:pb-28')}>
                    <h2 className="font-kufi text-3xl leading-tight font-bold tracking-tight md:text-4xl">
                        Agenda yang sudah berlangsung
                    </h2>
                    <div className="mt-10">
                        <AgendaMonths items={past} isPast />
                    </div>
                </section>
            )}
        </div>
    );
}

import { ArrowUpRight } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { gsap, prefersReducedMotion, useGSAP } from '@/lib/gsap';
import { contact } from '@/routes/public';

export function UnitSwitcher() {
    const { portalUnits: units, contact: contactInfo } = usePage().props;
    const [active, setActive] = useState(units[0]?.slug ?? '');
    const unit = units.find((item) => item.slug === active) ?? units[0];
    const panelRef = useRef<HTMLDivElement>(null);

    // Animasi isi panel setiap kali jenjang berganti.
    useGSAP(
        () => {
            if (prefersReducedMotion() || !panelRef.current) {
                return;
            }

            gsap.fromTo(
                panelRef.current,
                { opacity: 0, y: 12 },
                { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out' },
            );
        },
        { dependencies: [active] },
    );

    if (!unit) {
        return null;
    }

    return (
        <div>
            <div
                role="tablist"
                aria-label="Pilih jenjang pendidikan"
                className="grid grid-cols-2 gap-3 sm:grid-cols-4"
            >
                {units.map((item) => {
                    const selected = item.slug === active;

                    return (
                        <button
                            key={item.slug}
                            type="button"
                            role="tab"
                            id={`tab-${item.slug}`}
                            aria-selected={selected}
                            aria-controls={`panel-${item.slug}`}
                            onClick={() => setActive(item.slug)}
                            className={
                                'rounded-2xl px-4 py-4 text-left transition-colors ' +
                                (selected
                                    ? 'bg-forest text-bone'
                                    : 'bg-sand/60 text-ink hover:bg-sand')
                            }
                        >
                            <span className="block font-display text-xl leading-tight sm:text-2xl">
                                {item.level}
                            </span>
                            <span
                                className={
                                    'mt-2 block text-sm ' +
                                    (selected ? 'text-bone/70' : 'text-ink/60')
                                }
                            >
                                {item.ages}
                            </span>
                        </button>
                    );
                })}
            </div>

            <div
                ref={panelRef}
                role="tabpanel"
                id={`panel-${unit.slug}`}
                aria-labelledby={`tab-${unit.slug}`}
                className="mt-10 grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-start"
            >
                <figure>
                    <img
                        src={unit.photo}
                        alt={unit.photoAlt ?? ''}
                        loading="lazy"
                        className="aspect-[4/3] w-full rounded-[2rem] object-cover"
                    />
                    <figcaption className="mt-3 text-sm text-ink/55">
                        {unit.caption}
                    </figcaption>
                </figure>

                <div>
                    <h3 className="font-display text-3xl leading-tight tracking-tight">
                        {unit.name}
                    </h3>
                    <p className="mt-2 text-sm text-moss">{unit.tagline}</p>
                    <p className="mt-4 text-base leading-relaxed text-ink/70">
                        {unit.description}
                    </p>

                    <ul className="mt-6 grid gap-2 text-sm text-ink/75 sm:grid-cols-2">
                        {unit.programs.map((program) => (
                            <li key={program} className="flex gap-2">
                                <span
                                    aria-hidden="true"
                                    className="ring-bullet mt-2"
                                />
                                {program}
                            </li>
                        ))}
                    </ul>

                    {(unit.address || unit.phone || unit.email) && (
                        <dl className="mt-8 space-y-3 text-sm">
                            {unit.address && (
                                <div>
                                    <dt className="text-ink/50">Alamat</dt>
                                    <dd className="mt-0.5 text-ink/80">
                                        {unit.address}
                                    </dd>
                                </div>
                            )}
                            {unit.phone && (
                                <div>
                                    <dt className="text-ink/50">Telepon</dt>
                                    <dd className="mt-0.5 text-ink/80">
                                        {unit.phone}
                                    </dd>
                                </div>
                            )}
                            {unit.email && (
                                <div>
                                    <dt className="text-ink/50">Email</dt>
                                    <dd className="mt-0.5 break-all text-ink/80">
                                        {unit.email}
                                    </dd>
                                </div>
                            )}
                        </dl>
                    )}

                    <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
                        {unit.website && (
                            <a
                                href={unit.website}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 font-medium text-forest underline decoration-brass underline-offset-4 transition-colors hover:text-moss"
                            >
                                Situs {unit.level}
                                <ArrowUpRight
                                    className="size-4"
                                    aria-hidden="true"
                                />
                            </a>
                        )}
                        <a
                            href={contactInfo.ppdb_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-ink/60 transition-colors hover:text-ink"
                        >
                            Daftar PPDB
                        </a>
                        <Link
                            href={contact()}
                            className="text-ink/60 transition-colors hover:text-ink"
                        >
                            Tanya panitia
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}

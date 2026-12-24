import type { MdmBangunan, MdmFacilities } from '@/types/mdm';
import type { PortalProgram } from '@/types/portal';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useRef } from 'react';
import { PortalGallery, type GalleryItem } from '@/components/portal/gallery';
import { UnitSwitcher } from '@/components/portal/unit-switcher';
import { formatDate, ppdb, yayasan } from '@/data/portal';
import {
    gsap,
    prefersReducedMotion,
    ScrollTrigger,
    useGSAP,
    useReveal,
} from '@/lib/gsap';
import {
    agenda as agendaRoute,
    galeri,
    profil,
    program,
    units as unitsPage,
} from '@/routes/public';
import { index as beritaIndex } from '@/routes/public/berita';
import { show as beritaShow } from '@/routes/public/berita';

type HomePost = {
    slug: string;
    title: string;
    unit: string | null;
    date: string | null;
    image: string | null;
    image_alt: string | null;
    excerpt: string | null;
};

type HomeAgenda = {
    id: number;
    title: string;
    date: string | null;
    time: string | null;
    location: string | null;
};

type Props = {
    facilities?: MdmFacilities | null;
    buildings?: MdmBangunan[];
    ekstrakurikulerCount?: number;
    gallery?: GalleryItem[];
    news?: HomePost[];
    agenda?: HomeAgenda[];
    programs?: PortalProgram[];
};

const gallery: GalleryItem[] = [
    {
        type: 'video',
        youtubeId: 'dQw4w9WgXcQ',
        title: 'Profil singkat Yayasan Putra Harapan',
        caption: 'Sorotan kegiatan dan fasilitas Putra Harapan.',
    },
    {
        type: 'image',
        src: '/images/portal/sd-1.jpg',
        alt: 'Kegiatan belajar siswa SD Terpadu Putra Harapan',
    },
    {
        type: 'image',
        src: '/images/portal/smp-3.jpeg',
        alt: 'Siswa SMP Boarding School belajar di FMIPA UNSOED',
    },
    {
        type: 'image',
        src: '/images/portal/sma-1.jpg',
        alt: 'Khotmil Qur’an angkatan XI SMA Boarding School',
    },
    {
        type: 'image',
        src: '/images/portal/sd-5.jpg',
        alt: 'Siswa SD Putra Harapan memegang piala dan trofi',
    },
];

export default function PublicHome({
    facilities = null,
    buildings = [],
    ekstrakurikulerCount = 0,
    gallery: galleryItems = [],
    news = [],
    agenda = [],
    programs = [],
}: Props) {
    const { portalUnits: units, contact } = usePage().props;
    const [featured, ...rest] = news;
    const gallerySource = galleryItems.length > 0 ? galleryItems : gallery;
    const scope = useRef<HTMLDivElement>(null);
    const heroRef = useRef<HTMLElement>(null);

    /**
     * Public counters. Unit, extracurricular, and facility numbers come from
     * the portal units and MDM so they stay in sync with the yayasan master
     * data; the student count is curated copy for the public portal.
     */
    const homeStats = [
        { value: String(units.length), label: 'unit pendidikan' },
        {
            value: String(facilities?.bangunan ?? buildings.length),
            label: 'gedung sekolah dan asrama',
        },
        {
            value:
                ekstrakurikulerCount > 0 ? String(ekstrakurikulerCount) : '30+',
            label: 'ekstrakurikuler aktif',
        },
        { value: '1.150+', label: 'siswa aktif' },
    ];

    useReveal(scope);

    // Hero: parallax halus pada foto + motif lingkaran mengembang.
    useGSAP(
        () => {
            if (prefersReducedMotion() || !heroRef.current) {
                return;
            }

            const photo = heroRef.current.querySelector('[data-hero-photo]');
            const ring = heroRef.current.querySelector('[data-hero-ring]');
            const lines = heroRef.current.querySelectorAll('[data-hero-line]');

            if (ring) {
                gsap.from(ring, {
                    scale: 0.6,
                    opacity: 0,
                    duration: 1.4,
                    ease: 'power3.out',
                });
            }

            if (lines.length) {
                gsap.from(lines, {
                    yPercent: 110,
                    duration: 1,
                    ease: 'power4.out',
                    stagger: 0.12,
                    delay: 0.2,
                });
            }

            if (photo) {
                gsap.to(photo, {
                    yPercent: 12,
                    ease: 'none',
                    scrollTrigger: {
                        trigger: heroRef.current,
                        start: 'top top',
                        end: 'bottom top',
                        scrub: true,
                    },
                });
            }

            ScrollTrigger.refresh();
        },
        { scope: heroRef },
    );

    return (
        <div ref={scope}>
            <Head title="Yayasan Pendidikan Islam Putra Harapan">
                <meta
                    name="description"
                    content="Portal resmi Yayasan Pendidikan Islam Putra Harapan Purwokerto: TPA, PG, TK, SD, SMP, SMP Boarding, SMA, dan SMA Boarding School dalam satu lingkaran pendidikan."
                />
            </Head>

            {/* HERO — latar foto dengan motif lingkaran */}
            <section
                ref={heroRef}
                className="relative isolate overflow-hidden bg-forest-deep text-bone"
            >
                <img
                    data-hero-photo
                    src="/images/portal/sd-2.jpg"
                    alt="Siswa Putra Harapan mengikuti upacara pagi dengan bendera dan poster kegiatan"
                    className="absolute inset-0 -z-20 size-full scale-110 object-cover object-center"
                    fetchPriority="high"
                />
                {/* Flat scrim over the photo for legibility (no gradient) */}
                <div className="absolute inset-0 -z-10 bg-black/45" />

                {/* Motif lingkaran besar di kanan */}
                <div
                    data-hero-ring
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 -right-[18%] -z-10 hidden aspect-square w-[70vw] -translate-y-1/2 rounded-full border border-brass/30 md:block"
                >
                    <div className="absolute inset-[14%] rounded-full border border-brass/20" />
                    <div className="absolute inset-[30%] rounded-full bg-brass/10" />
                </div>

                <div className="mx-auto flex min-h-[82vh] max-w-6xl flex-col justify-end px-5 pt-24 pb-12 md:min-h-[88vh] md:pt-32 md:pb-16">
                    <h1 className="max-w-4xl font-display text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.96] tracking-tight">
                        <span className="block overflow-hidden">
                            <span data-hero-line className="block">
                                Yayasan
                            </span>
                        </span>
                        <span className="block overflow-hidden">
                            <span data-hero-line className="block">
                                Putra Harapan.
                            </span>
                        </span>
                    </h1>
                    <p className="mt-6 max-w-xl text-base leading-relaxed text-bone/80 md:text-lg">
                        {yayasan.intro}
                    </p>
                    <div className="mt-8 flex flex-wrap gap-3">
                        <a
                            href={contact.ppdb_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 rounded-full bg-brass px-5 py-3 text-sm font-medium text-ink transition-colors hover:bg-bone"
                        >
                            Daftar PPDB 2027/2028
                            <ArrowRight className="size-4" aria-hidden="true" />
                        </a>
                        <Link
                            href={profil()}
                            className="inline-flex items-center gap-2 rounded-full border border-bone/30 px-5 py-3 text-sm text-bone transition-colors hover:border-bone hover:bg-bone hover:text-forest"
                        >
                            Kenali yayasan
                        </Link>
                    </div>
                    <p className="mt-10 text-sm text-bone/60">
                        Upacara dan pembiasaan pagi di SD Terpadu Putra Harapan.
                    </p>
                </div>
            </section>

            {/* UNIT — kartu dengan mask lingkaran */}
            <section className="bg-bone text-ink">
                <div className="mx-auto max-w-6xl px-5 py-16 md:py-24">
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                        {units.map((unit) => (
                            <Link
                                key={unit.slug}
                                data-reveal
                                href={`${unitsPage().url}#${unit.slug}`}
                                className="group relative isolate flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-[2rem] bg-forest-deep p-5 text-bone"
                            >
                                <img
                                    src={unit.photo}
                                    alt={unit.photoAlt ?? ''}
                                    loading="lazy"
                                    className="absolute inset-0 -z-10 size-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
                                />
                                <div className="absolute inset-0 -z-10 bg-black/45 transition-colors group-hover:bg-black/55" />
                                <span className="font-display text-3xl leading-none">
                                    {unit.level}
                                </span>
                                <span className="mt-2 flex items-center justify-between gap-2 text-sm text-bone/80">
                                    {unit.ages}
                                    <ArrowUpRight
                                        className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                                        aria-hidden="true"
                                    />
                                </span>
                            </Link>
                        ))}
                    </div>
                </div>
            </section>

            {/* STATEMENT */}
            <section className="mx-auto max-w-6xl px-5 py-20 md:py-28">
                <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
                    <h2
                        data-reveal
                        className="max-w-md font-display text-3xl leading-tight tracking-tight md:text-5xl"
                    >
                        Satu yayasan, delapan unit.
                    </h2>
                    <div
                        data-reveal
                        className="space-y-6 text-base leading-relaxed text-ink/75 md:text-lg"
                    >
                        <p>
                            Yayasan Pendidikan Islam Putra Harapan menaungi TPA,
                            PG, TK, SD, SMP, SMP Boarding, SMA, dan SMA Boarding
                            School di Purwokerto Barat. Setiap unit punya ritme
                            dan programnya sendiri, tetapi semuanya berdiri di
                            atas pembiasaan yang sama: ibadah, adab, dan rasa
                            ingin tahu.
                        </p>
                        <p>
                            Anak tidak berpindah dunia ketika naik jenjang.
                            Guru, bahasa pembinaan, dan harapan orang tua
                            berjalan dalam satu garis yang bisa diikuti dari
                            usia dini sampai siap melanjutkan studi.
                        </p>
                    </div>
                </div>

                <dl className="mt-16 grid grid-cols-2 gap-x-6 gap-y-10 md:mt-24 md:grid-cols-4">
                    {homeStats.map((stat) => (
                        <div key={stat.label} data-reveal>
                            <dt className="sr-only">{stat.label}</dt>
                            <dd>
                                <span className="block font-display text-4xl leading-none text-forest md:text-6xl">
                                    {stat.value}
                                </span>
                                <span className="mt-3 block text-sm text-ink/60">
                                    {stat.label}
                                </span>
                            </dd>
                        </div>
                    ))}
                </dl>

                <div className="mt-12">
                    <Link
                        href={profil()}
                        className="inline-flex items-center gap-2 font-medium text-forest underline decoration-brass underline-offset-4 transition-colors hover:text-moss"
                    >
                        Baca profil yayasan
                        <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                </div>
            </section>

            {/* UNIT SWITCHER */}
            <section className="bg-paper">
                <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
                    <div data-reveal className="max-w-2xl">
                        <h2 className="font-display text-3xl leading-tight tracking-tight md:text-5xl">
                            Pilih jenjangnya.
                        </h2>
                        <p className="mt-4 text-base leading-relaxed text-ink/70">
                            Setiap jenjang punya usia, program, dan alamat yang
                            berbeda. Bandingkan kedelapannya di satu tempat.
                        </p>
                    </div>

                    <div className="mt-10" data-reveal>
                        <UnitSwitcher />
                    </div>

                    <div className="mt-10">
                        <Link
                            href={unitsPage()}
                            className="inline-flex items-center gap-2 text-sm font-medium text-forest underline decoration-brass underline-offset-4 transition-colors hover:text-moss"
                        >
                            Lihat semua unit pendidikan
                            <ArrowRight className="size-4" aria-hidden="true" />
                        </Link>
                    </div>
                </div>
            </section>

            {/* PROGRAM */}
            <section className="mx-auto max-w-6xl px-5 py-20 md:py-28">
                <div data-reveal className="max-w-2xl">
                    <h2 className="font-display text-3xl leading-tight tracking-tight md:text-5xl">
                        Yang kami rawat setiap hari.
                    </h2>
                    <p className="mt-4 text-base leading-relaxed text-ink/70">
                        Program lintas jenjang yang menyambung pembiasaan di
                        sekolah dan asrama.
                    </p>
                </div>

                <div className="mt-12 grid gap-x-12 gap-y-10 md:grid-cols-2">
                    {programs.map((item) => (
                        <article key={item.slug} data-reveal>
                            <h3 className="font-display text-2xl leading-tight tracking-tight">
                                {item.title}
                            </h3>
                            <p className="mt-2 text-base leading-relaxed text-ink/70">
                                {item.summary}
                            </p>
                            {item.unit && (
                                <p className="mt-3 flex items-center gap-2 text-sm text-moss">
                                    <span
                                        className="ring-bullet"
                                        aria-hidden="true"
                                    />
                                    {item.unit}
                                </p>
                            )}
                        </article>
                    ))}
                </div>

                <div className="mt-12">
                    <Link
                        href={program()}
                        className="inline-flex items-center gap-2 text-sm font-medium text-forest underline decoration-brass underline-offset-4 transition-colors hover:text-moss"
                    >
                        Selengkapnya tentang program
                        <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                </div>
            </section>

            {/* NEWS */}
            <section className="bg-paper">
                <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
                    <div data-reveal>
                        <h2 className="font-display text-3xl leading-tight tracking-tight md:text-5xl">
                            Kabar dari unit-unit kami.
                        </h2>
                        <p className="mt-4 max-w-xl text-base leading-relaxed text-ink/70">
                            Kegiatan belajar, prestasi, dan agenda terbaru dari
                            lingkungan Putra Harapan.
                        </p>
                    </div>

                    {featured && (
                        <div className="mt-10 grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
                            <Link
                                href={beritaShow(featured.slug)}
                                className="group overflow-hidden rounded-[2rem]"
                                data-reveal
                            >
                                <img
                                    src={featured.image ?? ''}
                                    alt={featured.image_alt ?? featured.title}
                                    loading="lazy"
                                    className="aspect-[4/3] w-full object-cover transition-transform duration-700 group-hover:scale-105"
                                />
                            </Link>

                            <div className="flex flex-col" data-reveal>
                                <Link
                                    href={beritaShow(featured.slug)}
                                    className="group"
                                >
                                    <h3 className="font-display text-2xl leading-tight tracking-tight transition-colors group-hover:text-moss md:text-4xl">
                                        {featured.title}
                                    </h3>
                                    <p className="mt-3 text-base leading-relaxed text-ink/70">
                                        {featured.excerpt}
                                    </p>
                                    <p className="mt-3 text-sm text-ink/55">
                                        {featured.unit}
                                        {featured.unit &&
                                            featured.date &&
                                            ' · '}
                                        {featured.date &&
                                            formatDate(featured.date)}
                                    </p>
                                </Link>

                                <div className="mt-10 space-y-8 lg:mt-auto lg:pt-10">
                                    {rest.map((post) => (
                                        <Link
                                            key={post.slug}
                                            href={beritaShow(post.slug)}
                                            className="group grid grid-cols-[112px_1fr] gap-4 sm:grid-cols-[144px_1fr] sm:gap-5"
                                        >
                                            <img
                                                src={post.image ?? ''}
                                                alt={
                                                    post.image_alt ?? post.title
                                                }
                                                loading="lazy"
                                                className="aspect-[4/3] w-full rounded-2xl object-cover"
                                            />
                                            <div>
                                                <h3 className="text-base leading-snug font-medium transition-colors group-hover:text-moss">
                                                    {post.title}
                                                </h3>
                                                <p className="mt-1 text-sm text-ink/55">
                                                    {post.date &&
                                                        formatDate(
                                                            post.date,
                                                            'short',
                                                        )}
                                                    {post.date &&
                                                        post.unit &&
                                                        ' · '}
                                                    {post.unit}
                                                </p>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="mt-10">
                        <Link
                            href={beritaIndex()}
                            className="inline-flex items-center gap-2 text-sm font-medium text-forest underline decoration-brass underline-offset-4 transition-colors hover:text-moss"
                        >
                            Semua berita
                            <ArrowRight className="size-4" aria-hidden="true" />
                        </Link>
                    </div>
                </div>
            </section>

            {/* GALLERY */}
            <section className="mx-auto max-w-6xl px-5 py-20 md:py-28">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <h2
                        data-reveal
                        className="font-display text-3xl leading-tight tracking-tight md:text-5xl"
                    >
                        Galeri kegiatan Putra Harapan.
                    </h2>
                    <Link
                        href={galeri()}
                        className="inline-flex items-center gap-2 text-sm font-medium text-forest underline decoration-brass underline-offset-4 transition-colors hover:text-moss"
                    >
                        Lihat galeri
                        <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                </div>

                <PortalGallery items={gallerySource} />
            </section>

            {/* AGENDA */}
            <section className="bg-forest-deep text-bone">
                <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                        <h2
                            data-reveal
                            className="font-display text-3xl leading-tight tracking-tight md:text-5xl"
                        >
                            Agenda terdekat.
                        </h2>
                        <Link
                            href={agendaRoute()}
                            className="inline-flex items-center gap-2 text-sm text-bone/70 underline decoration-brass underline-offset-4 transition-colors hover:text-bone"
                        >
                            Semua agenda
                            <ArrowRight className="size-4" aria-hidden="true" />
                        </Link>
                    </div>

                    {agenda.length === 0 ? (
                        <p className="mt-10 text-sm text-bone/60">
                            Belum ada agenda terdekat.
                        </p>
                    ) : (
                        <ul className="mt-10">
                            {agenda.slice(0, 4).map((item) => (
                                <li
                                    key={`${item.date}-${item.title}`}
                                    data-reveal
                                    className="grid gap-2 py-6 sm:grid-cols-[120px_1fr] sm:gap-8"
                                >
                                    <p className="font-display text-xl text-brass">
                                        {item.date
                                            ? formatDate(item.date, 'short')
                                            : '—'}
                                    </p>
                                    <div>
                                        <h3 className="text-lg font-medium">
                                            {item.title}
                                        </h3>
                                        <p className="mt-1 text-sm text-bone/60">
                                            {[item.time, item.location]
                                                .filter(Boolean)
                                                .join(' · ')}
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </section>

            {/* CTA */}
            <section className="bg-brass text-ink">
                <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-[1.05fr_0.95fr] md:items-end md:py-24">
                    <div data-reveal>
                        <h2 className="max-w-xl font-display text-4xl leading-[1.02] tracking-tight lg:text-6xl">
                            Penerimaan Murid Baru 2027/2028.
                        </h2>
                        <p className="mt-5 max-w-lg text-base leading-relaxed text-ink/75">
                            Pendaftaran dibuka untuk TPA, PG, TK, SD, SMP, SMP
                            Boarding, SMA, dan SMA Boarding School. Ikuti
                            alurnya, atau hubungi panitia untuk bertanya
                            langsung.
                        </p>
                        <div className="mt-8 flex flex-wrap gap-3">
                            <a
                                href={contact.ppdb_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-3 text-sm font-medium text-bone transition-colors hover:bg-forest-deep"
                            >
                                Daftar PPDB
                                <ArrowRight
                                    className="size-4"
                                    aria-hidden="true"
                                />
                            </a>
                            <a
                                href={`tel:${contact.ppdb_phone.replace(/\D/g, '')}`}
                                className="inline-flex items-center gap-2 rounded-full border border-ink/30 px-5 py-3 text-sm transition-colors hover:bg-ink hover:text-bone"
                            >
                                {contact.ppdb_phone}
                            </a>
                        </div>
                    </div>

                    <ol className="space-y-5 text-sm" data-reveal>
                        {ppdb.steps.slice(0, 3).map((step, index) => (
                            <li
                                key={step.title}
                                className="grid grid-cols-[32px_1fr] gap-3"
                            >
                                <span className="grid size-8 place-items-center rounded-full bg-forest font-display text-base leading-none text-bone">
                                    {index + 1}
                                </span>
                                <span>
                                    <span className="block font-medium">
                                        {step.title}
                                    </span>
                                    <span className="mt-1 block text-ink/70">
                                        {step.description}
                                    </span>
                                </span>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>
        </div>
    );
}

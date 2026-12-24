import type { MdmBangunan, MdmFacilities } from '@/types/mdm';
import type { PortalProgram } from '@/types/portal';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { useRef, useState } from 'react';
import { AgeFinder } from '@/components/portal/age-finder';
import { GalleryLightbox, type GalleryItem } from '@/components/portal/gallery';
import {
    NewsCard,
    newsTone,
    type NewsCardPost,
} from '@/components/portal/news-card';
import {
    DateTile,
    EmptyState,
    MoreLink,
} from '@/components/portal/portal-blocks';
import { PortalMotif } from '@/components/portal/portal-motif';
import { UnitStar } from '@/components/portal/unit-star';
import { dateParts, ppdb, whatsappUrl } from '@/data/portal';
import { gsap, prefersReducedMotion, useGSAP, useReveal } from '@/lib/gsap';
import { container, heading } from '@/lib/portal-ui';
import { cn } from '@/lib/utils';
import {
    agenda as agendaRoute,
    galeri,
    profil,
    program,
} from '@/routes/public';
import { index as beritaIndex } from '@/routes/public/berita';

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
    news?: NewsCardPost[];
    agenda?: HomeAgenda[];
    programs?: PortalProgram[];
};

type PhotoItem = Extract<GalleryItem, { type: 'image' }>;

const isPhoto = (item: GalleryItem): item is PhotoItem => item.type === 'image';

/** Number of small photos that completes the mosaic grid. */
const MOSAIC_PHOTOS = 5;

const leadPhoto: PhotoItem = {
    type: 'image',
    src: '/images/portal/sma-3.jpg',
    alt: 'Dua siswa SMA Putra Harapan membidik sasaran dalam latihan panahan',
};

/** Fills the mosaic when the managed gallery holds fewer photos. */
const fallbackPhotos: PhotoItem[] = [
    {
        type: 'image',
        src: '/images/portal/sd-4.jpg',
        alt: 'Anak-anak Putra Harapan naik kereta wisata saat kegiatan luar kelas',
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
        src: '/images/portal/sd-1.jpg',
        alt: 'Haflah akhirussanah SD Terpadu Putra Harapan',
    },
    {
        type: 'image',
        src: '/images/portal/sd-3.jpg',
        alt: 'Siswa SD Putra Harapan berkumpul di halaman sekolah',
    },
];

export default function PublicHome({
    facilities = null,
    buildings = [],
    ekstrakurikulerCount = 0,
    gallery = [],
    news = [],
    agenda = [],
    programs = [],
}: Props) {
    const { portalUnits: units, contact } = usePage().props;
    const [openPhoto, setOpenPhoto] = useState<GalleryItem | null>(null);
    const scope = useRef<HTMLDivElement>(null);
    const heroRef = useRef<HTMLElement>(null);
    const verseRef = useRef<HTMLElement>(null);

    const buildingCount = facilities?.bangunan ?? buildings.length;
    const managedPhotos = gallery.filter(isPhoto);
    const managedSources = managedPhotos.map((photo) => photo.src);
    const mosaicPhotos = [
        ...managedPhotos,
        ...fallbackPhotos.filter(
            (photo) => !managedSources.includes(photo.src),
        ),
    ].slice(0, MOSAIC_PHOTOS);

    useReveal(scope);

    // Judul hero naik baris demi baris, bersamaan dengan bintang menyatu.
    useGSAP(
        () => {
            if (prefersReducedMotion()) {
                return;
            }

            gsap.from('[data-hero-line]', {
                yPercent: 110,
                duration: 0.9,
                ease: 'power4.out',
                stagger: 0.1,
                clearProps: 'transform',
            });
        },
        { scope: heroRef },
    );

    // Cahaya di dinding kerawang bergeser pelan saat ayat dilewati.
    useGSAP(
        () => {
            if (prefersReducedMotion() || !verseRef.current) {
                return;
            }

            gsap.fromTo(
                '[data-verse-wall]',
                { yPercent: -8 },
                {
                    yPercent: 8,
                    ease: 'none',
                    scrollTrigger: {
                        trigger: verseRef.current,
                        start: 'top bottom',
                        end: 'bottom top',
                        scrub: true,
                    },
                },
            );
        },
        { scope: verseRef },
    );

    return (
        <div ref={scope} className="bg-white text-nila">
            <Head title="Yayasan Pendidikan Islam Putra Harapan">
                <meta
                    name="description"
                    content="Portal resmi Yayasan Pendidikan Islam Putra Harapan Purwokerto: TPA, PG, TK, SD, SMP, dan SMA dalam satu lingkaran pendidikan, dengan pilihan boarding di SMP dan SMA."
                />
            </Head>

            {/* HERO: bintang unit pendidikan */}
            <section
                ref={heroRef}
                className="relative overflow-hidden bg-laut text-white"
            >
                <PortalMotif variant="khatam" className="text-white/[0.07]" />
                <div
                    className={cn(
                        container,
                        'relative grid items-center gap-12 pt-10 pb-16 lg:min-h-[min(calc(100svh-74px),58rem)] lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:py-10',
                    )}
                >
                    <div>
                        <h1 className="font-kufi text-[clamp(2.6rem,5.6vw,5.25rem)] leading-[1.04] font-bold tracking-tight">
                            {[
                                'Dari belajar',
                                'jalan sampai',
                                'siap kuliah.',
                            ].map((line) => (
                                <span
                                    key={line}
                                    className="-mb-[0.12em] -ml-[0.12em] block overflow-hidden pb-[0.12em] pl-[0.12em]"
                                >
                                    <span data-hero-line className="block">
                                        {line}{' '}
                                    </span>
                                </span>
                            ))}
                        </h1>
                        <p className="mt-7 max-w-[34rem] text-lg leading-relaxed text-white/95">
                            Yayasan Pendidikan Islam Putra Harapan mendampingi
                            anak sejak penitipan hingga lulus SMA. Enam unit di
                            Purwokerto, satu cara mendidik: iman, ilmu, amal,
                            dan akhlak.
                        </p>
                        <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
                            <a
                                href={contact.ppdb_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2.5 rounded-xl bg-kunyit px-6 py-4 text-base font-semibold text-nila transition-colors hover:bg-kunyit-muda"
                            >
                                Daftar PPDB {ppdb.year}
                                <ArrowRight
                                    className="size-4"
                                    aria-hidden="true"
                                />
                            </a>
                            <MoreLink href={profil()}>Kenali yayasan</MoreLink>
                        </div>
                    </div>

                    <UnitStar units={units} />
                </div>
            </section>

            {/* PENCARI JENJANG MENURUT USIA */}
            <section className={cn(container, 'py-20 md:py-28')}>
                <AgeFinder units={units} />
            </section>

            {/* AYAT */}
            <section
                ref={verseRef}
                className="relative isolate overflow-hidden bg-nila text-white"
            >
                <img
                    data-verse-wall
                    src="/images/portal/tekstur-abstrak.png"
                    alt=""
                    loading="lazy"
                    className="absolute inset-x-0 -top-[12%] -z-10 h-[124%] w-full object-cover"
                />
                <div className="absolute inset-0 -z-10 bg-nila/45" />
                <figure
                    className={cn(
                        container,
                        'flex min-h-[34rem] flex-col items-center justify-center py-24 text-center md:min-h-[42rem]',
                    )}
                >
                    <blockquote>
                        <p
                            lang="ar"
                            dir="rtl"
                            className="font-naskh text-[clamp(2.5rem,7.5vw,6.5rem)] leading-[1.7]"
                        >
                            اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ
                        </p>
                        <p className="mx-auto mt-6 max-w-2xl text-xl leading-relaxed md:text-2xl">
                            “Bacalah dengan (menyebut) nama Tuhanmu yang
                            menciptakan.”
                        </p>
                    </blockquote>
                    <figcaption className="mt-4 text-base text-white/90">
                        QS. Al-‘Alaq: 1
                    </figcaption>
                </figure>
            </section>

            {/* PROGRAM */}
            {programs.length > 0 && (
                <section
                    className={cn(
                        container,
                        'grid gap-12 py-20 md:py-28 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20',
                    )}
                >
                    <div className="lg:sticky lg:top-28 lg:self-start">
                        <h2 className={heading}>
                            Yang kami rawat setiap hari.
                        </h2>
                        <p className="mt-5 max-w-md text-lg leading-relaxed text-nila/80">
                            Program lintas jenjang yang menyambung kebiasaan di
                            kelas, di rumah, dan di asrama.
                        </p>
                        <div className="mt-7">
                            <MoreLink href={program()}>Semua program</MoreLink>
                        </div>
                        <div className="khatam mt-10 hidden aspect-square w-full max-w-[22rem] lg:block">
                            <img
                                src="/images/portal/sd-6.jpg"
                                alt="Siswa Putra Harapan menulis di kelas"
                                loading="lazy"
                                className="size-full object-cover"
                            />
                        </div>
                    </div>

                    <ul className="border-t-2 border-nila">
                        {programs.map((item) => (
                            <li key={item.slug} className="border-b border-abu">
                                <Link
                                    href={program()}
                                    className="group -mx-4 grid gap-x-8 gap-y-2 rounded-lg px-4 py-7 transition-colors hover:bg-awan sm:grid-cols-[1fr_1.1fr]"
                                >
                                    <h3 className="font-kufi text-xl leading-snug font-bold md:text-2xl">
                                        {item.title}
                                    </h3>
                                    <div>
                                        <p className="text-base leading-relaxed text-nila/85">
                                            {item.summary}
                                        </p>
                                        {item.unit && (
                                            <p className="mt-2 text-[15px] font-semibold text-laut">
                                                {item.unit}
                                            </p>
                                        )}
                                    </div>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {/* MOSAIK KEGIATAN */}
            <section className="bg-awan">
                <div className={cn(container, 'py-20 md:py-28')}>
                    <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
                        <h2 className={cn(heading, 'max-w-2xl')}>
                            Belajar tidak berhenti di ruang kelas.
                        </h2>
                        <MoreLink href={galeri()}>Buka galeri</MoreLink>
                    </div>

                    <div className="mt-12 grid auto-rows-[9.5rem] grid-cols-2 gap-3 sm:auto-rows-[13rem] md:grid-cols-4 md:gap-4">
                        <PhotoTile
                            photo={leadPhoto}
                            onOpen={setOpenPhoto}
                            className="col-span-2 row-span-2 *:object-[22%_center]"
                        />

                        <div
                            data-reveal
                            className="col-span-2 flex items-end justify-between gap-5 rounded-2xl bg-delima p-6 text-white md:p-7"
                        >
                            {ekstrakurikulerCount > 0 && (
                                <p className="font-kufi text-[clamp(4rem,8vw,7rem)] leading-[0.8] font-bold tracking-tight">
                                    {ekstrakurikulerCount}
                                </p>
                            )}
                            <p className="max-w-[15rem] text-base leading-snug font-medium md:text-lg">
                                {ekstrakurikulerCount > 0
                                    ? 'kegiatan ekstrakurikuler, dari panahan sampai coding'
                                    : 'Ekstrakurikuler dari panahan sampai coding'}
                            </p>
                        </div>

                        {mosaicPhotos.slice(0, 1).map((photo) => (
                            <PhotoTile
                                key={photo.src}
                                photo={photo}
                                onOpen={setOpenPhoto}
                            />
                        ))}

                        <div
                            data-reveal
                            className="flex flex-col justify-between rounded-2xl bg-kunyit p-5 md:p-6"
                        >
                            {buildingCount > 0 && (
                                <p className="font-kufi text-5xl leading-none font-bold tracking-tight md:text-6xl">
                                    {buildingCount}
                                </p>
                            )}
                            <p className="mt-auto text-base leading-snug font-medium">
                                gedung sekolah dan asrama
                            </p>
                        </div>

                        {mosaicPhotos.slice(1).map((photo) => (
                            <PhotoTile
                                key={photo.src}
                                photo={photo}
                                onOpen={setOpenPhoto}
                            />
                        ))}
                    </div>
                </div>
                <GalleryLightbox
                    item={openPhoto}
                    onClose={() => setOpenPhoto(null)}
                />
            </section>

            {/* BERITA DAN AGENDA */}
            <section
                className={cn(
                    container,
                    'grid gap-16 py-20 md:py-28 lg:grid-cols-[1.65fr_1fr] lg:gap-14',
                )}
            >
                <div>
                    <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
                        <h2 className={heading}>Kabar terbaru</h2>
                        <MoreLink href={beritaIndex()}>Semua berita</MoreLink>
                    </div>
                    {news.length > 0 ? (
                        <div className="mt-10 grid gap-4 md:grid-cols-2">
                            {news.map((post, index) => (
                                <NewsCard
                                    key={post.slug}
                                    post={post}
                                    tone={newsTone(index)}
                                    featured={index === 0}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="mt-10">
                            <EmptyState>
                                Belum ada berita baru. Sambil menunggu, lihat
                                foto kegiatan di galeri.
                            </EmptyState>
                        </div>
                    )}
                </div>

                <div>
                    <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
                        <h2 className={heading}>Agenda</h2>
                        <MoreLink href={agendaRoute()}>Semua agenda</MoreLink>
                    </div>
                    {agenda.length > 0 ? (
                        <ul className="mt-10 border-t-2 border-nila">
                            {agenda.map((item) => {
                                const date = item.date
                                    ? dateParts(item.date)
                                    : null;

                                return (
                                    <li
                                        key={item.id}
                                        className="grid grid-cols-[4.75rem_1fr] gap-5 border-b border-abu py-6"
                                    >
                                        <DateTile date={item.date} />
                                        <div>
                                            <h3 className="font-kufi text-lg leading-snug font-bold">
                                                {item.title}
                                            </h3>
                                            <p className="mt-2 text-[15px] leading-relaxed text-nila/80">
                                                {[
                                                    date?.weekday,
                                                    item.time &&
                                                        `pukul ${item.time}`,
                                                    item.location,
                                                ]
                                                    .filter(Boolean)
                                                    .join(', ')}
                                            </p>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    ) : (
                        <div className="mt-10">
                            <EmptyState>
                                Belum ada agenda terdekat. Jadwal berikutnya
                                akan muncul di sini.
                            </EmptyState>
                        </div>
                    )}
                </div>
            </section>

            {/* PPDB */}
            <section className="relative isolate overflow-hidden bg-kunyit">
                <PortalMotif
                    variant="khatam"
                    className="-z-10 text-nila/[0.07]"
                />
                <div
                    className={cn(
                        container,
                        'grid gap-14 py-20 md:py-28 lg:grid-cols-2 lg:gap-20',
                    )}
                >
                    <div>
                        <h2 className="font-kufi text-[clamp(2.4rem,5.6vw,5rem)] leading-[1.04] font-bold tracking-tight">
                            Penerimaan Murid Baru {ppdb.year}
                        </h2>
                        <p className="mt-6 max-w-lg text-lg leading-relaxed">
                            Pendaftaran dibuka untuk semua jenjang, dari TPA
                            sampai SMA. SMP dan SMA juga membuka pilihan
                            boarding. Masih ragu memilih? Tanyakan langsung ke
                            panitia.
                        </p>
                        <div className="mt-9 flex flex-wrap gap-3">
                            <a
                                href={contact.ppdb_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2.5 rounded-xl bg-nila px-6 py-4 text-base font-semibold text-white transition-colors hover:bg-laut"
                            >
                                Daftar sekarang
                                <ArrowRight
                                    className="size-4"
                                    aria-hidden="true"
                                />
                            </a>
                            <a
                                href={whatsappUrl(contact.ppdb_phone)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center rounded-xl border-2 border-nila px-6 py-3.5 text-base font-semibold transition-colors hover:bg-nila hover:text-white"
                            >
                                WhatsApp {contact.ppdb_phone}
                            </a>
                        </div>
                    </div>

                    <ol className="space-y-8 lg:pt-3">
                        {ppdb.steps.map((step, index) => (
                            <li
                                key={step.title}
                                className="grid grid-cols-[3.5rem_1fr] gap-5"
                            >
                                <span className="khatam grid size-14 place-items-center bg-nila font-kufi text-lg font-bold text-white">
                                    {index + 1}
                                </span>
                                <div>
                                    <h3 className="font-kufi text-xl font-bold">
                                        {step.title}
                                    </h3>
                                    <p className="mt-1.5 max-w-md text-base leading-relaxed">
                                        {step.description}
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>
        </div>
    );
}

function PhotoTile({
    photo,
    onOpen,
    className,
}: {
    photo: PhotoItem;
    onOpen: (photo: PhotoItem) => void;
    className?: string;
}) {
    return (
        <button
            type="button"
            data-reveal
            onClick={() => onOpen(photo)}
            aria-label={`Perbesar gambar: ${photo.alt}`}
            className={cn(
                'group cursor-zoom-in overflow-hidden rounded-2xl bg-abu focus-visible:outline-nila!',
                className,
            )}
        >
            <img
                src={photo.src}
                alt={photo.alt}
                loading="lazy"
                className="size-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none"
            />
        </button>
    );
}

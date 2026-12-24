import { Head, Link } from '@inertiajs/react';
import { ArrowRight, Pin } from 'lucide-react';
import { useRef } from 'react';
import { PageHero } from '@/components/portal/page-hero';
import { PortalPagination } from '@/components/portal/pagination';
import { DateTile, EmptyState } from '@/components/portal/portal-blocks';
import { UnitFilter, type UnitOption } from '@/components/portal/unit-filter';
import { useReveal } from '@/lib/gsap';
import { container } from '@/lib/portal-ui';
import { cn } from '@/lib/utils';
import { index as pengumumanIndex, show } from '@/routes/public/pengumuman';
import type { PortalPagination as PaginationMeta } from '@/types';

type DbPost = {
    id: number;
    slug: string;
    category: 'berita' | 'pengumuman';
    title: string;
    unit: string | null;
    date: string | null;
    image: string | null;
    image_alt: string | null;
    excerpt: string | null;
    pinned: boolean;
};

export default function PublicAnnouncements({
    posts,
    pagination,
    units = [],
    unitId = null,
}: {
    posts: DbPost[];
    pagination?: PaginationMeta;
    units?: UnitOption[];
    unitId?: number | null;
}) {
    const scope = useRef<HTMLDivElement>(null);

    useReveal(scope);

    const sorted = [...posts].sort((a, b) => {
        if (a.pinned !== b.pinned) {
            return a.pinned ? -1 : 1;
        }

        return (b.date ?? '').localeCompare(a.date ?? '');
    });

    return (
        <div ref={scope}>
            <Head title="Pengumuman">
                <meta
                    name="description"
                    content="Pengumuman resmi Yayasan Pendidikan Islam Putra Harapan Purwokerto: PPDB, jadwal akademik, libur, dan administrasi."
                />
            </Head>

            <PageHero
                title="Pengumuman resmi yayasan."
                lead="Informasi yang berlaku untuk seluruh unit atau salah satu jenjang. Baca sampai selesai sebelum bertanya ke panitia."
            />

            <section className={cn(container, 'py-12 md:py-16')}>
                <UnitFilter
                    units={units}
                    current={unitId}
                    url={pengumumanIndex.url()}
                />

                <div className="mt-8">
                    {sorted.length === 0 ? (
                        <EmptyState>
                            {unitId === null
                                ? 'Belum ada pengumuman.'
                                : 'Belum ada pengumuman untuk unit ini. Coba pilih “Semua unit”.'}
                        </EmptyState>
                    ) : (
                        <ul className="space-y-3">
                            {sorted.map((post) => (
                                <li key={post.slug} data-reveal>
                                    <Link
                                        href={show(post.slug)}
                                        className={cn(
                                            'group grid gap-x-8 gap-y-5 rounded-2xl p-6 transition-colors sm:grid-cols-[4.75rem_1fr_auto] md:p-8',
                                            post.pinned
                                                ? 'bg-nila text-white'
                                                : 'bg-awan hover:bg-langit/50',
                                        )}
                                    >
                                        <DateTile
                                            date={post.date}
                                            className={
                                                post.pinned
                                                    ? 'bg-kunyit'
                                                    : 'bg-langit'
                                            }
                                        />
                                        <div>
                                            {(post.pinned || post.unit) && (
                                                <p className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px] font-semibold">
                                                    {post.pinned && (
                                                        <span className="inline-flex items-center gap-1.5">
                                                            <Pin
                                                                className="size-4"
                                                                aria-hidden="true"
                                                            />
                                                            Disematkan
                                                        </span>
                                                    )}
                                                    {post.unit}
                                                </p>
                                            )}
                                            <h2 className="font-kufi text-xl leading-snug font-bold decoration-2 underline-offset-4 group-hover:underline md:text-2xl">
                                                {post.title}
                                            </h2>
                                            {post.excerpt && (
                                                <p className="mt-3 max-w-3xl text-base leading-relaxed">
                                                    {post.excerpt}
                                                </p>
                                            )}
                                        </div>
                                        <ArrowRight
                                            className="hidden size-6 self-center transition-transform group-hover:translate-x-1 sm:block"
                                            aria-hidden="true"
                                        />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <PortalPagination pagination={pagination} />
            </section>
        </div>
    );
}

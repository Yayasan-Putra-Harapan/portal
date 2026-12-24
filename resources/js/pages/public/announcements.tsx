import { Head, Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { useRef } from 'react';
import { PageHero } from '@/components/portal/page-hero';
import { PortalPagination } from '@/components/portal/pagination';
import { UnitFilter, type UnitOption } from '@/components/portal/unit-filter';
import { formatDate } from '@/data/portal';
import { useReveal } from '@/lib/gsap';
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

type PostCard = {
    slug: string;
    title: string;
    unit: string | null;
    date: string | null;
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

    const source: PostCard[] = posts
        .map((post) => ({
            slug: post.slug,
            title: post.title,
            unit: post.unit,
            date: post.date,
            excerpt: post.excerpt,
            pinned: post.pinned,
        }))
        .sort((a, b) => {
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

            {units.length > 0 && (
                <div className="mx-auto flex max-w-6xl justify-end px-5 pt-10">
                    <UnitFilter
                        units={units}
                        current={unitId}
                        url={pengumumanIndex.url()}
                    />
                </div>
            )}

            <section className="mx-auto max-w-6xl px-5 py-16 md:py-24">
                {source.length === 0 ? (
                    <p className="text-sm text-ink/60">Belum ada pengumuman.</p>
                ) : (
                    <ul className="space-y-4">
                        {source.map((post) => (
                            <li key={post.slug} data-reveal>
                                <Link
                                    href={show(post.slug)}
                                    className={
                                        'group block rounded-[2rem] py-8 transition-colors ' +
                                        (post.pinned
                                            ? 'bg-sand/60 px-6 md:px-8'
                                            : 'px-0')
                                    }
                                >
                                    <p className="text-sm text-ink/55">
                                        {post.date && formatDate(post.date)}
                                        {post.date && post.unit && ' · '}
                                        {post.unit}
                                    </p>
                                    <h2 className="mt-2 font-display text-2xl leading-tight tracking-tight transition-colors group-hover:text-moss md:text-3xl">
                                        {post.title}
                                    </h2>
                                    {post.excerpt && (
                                        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-ink/70">
                                            {post.excerpt}
                                        </p>
                                    )}
                                    <span className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-forest">
                                        Baca pengumuman
                                        <ArrowRight
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}

                <PortalPagination pagination={pagination} />
            </section>
        </div>
    );
}

import { Head, Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { useRef } from 'react';
import { PageHero } from '@/components/portal/page-hero';
import { PortalPagination } from '@/components/portal/pagination';
import { UnitFilter, type UnitOption } from '@/components/portal/unit-filter';
import { formatDate } from '@/data/portal';
import { useReveal } from '@/lib/gsap';
import { index as beritaIndex, show } from '@/routes/public/berita';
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
    image: string | null;
    imageAlt: string | null;
    excerpt: string | null;
};

function toCards(posts: DbPost[]): PostCard[] {
    return posts.map((post) => ({
        slug: post.slug,
        title: post.title,
        unit: post.unit,
        date: post.date,
        image: post.image,
        imageAlt: post.image_alt,
        excerpt: post.excerpt,
    }));
}

export default function PublicNewsIndex({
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

    const source = toCards(posts);
    const sorted = [...source].sort((a, b) =>
        (b.date ?? '').localeCompare(a.date ?? ''),
    );
    const [featured, ...rest] = sorted;

    return (
        <div ref={scope}>
            <Head title="Berita">
                <meta
                    name="description"
                    content="Berita kegiatan, prestasi, dan kabar terbaru dari unit pendidikan Putra Harapan Purwokerto."
                />
            </Head>

            <PageHero
                title="Kabar dari unit-unit kami."
                lead="Kegiatan belajar, prestasi siswa, dan catatan dari asrama. Semua ditulis dari lingkungan Putra Harapan."
            />

            {units.length > 0 && (
                <div className="mx-auto flex max-w-6xl justify-end px-5 pt-10">
                    <UnitFilter
                        units={units}
                        current={unitId}
                        url={beritaIndex.url()}
                    />
                </div>
            )}

            {featured && (
                <section className="mx-auto max-w-6xl px-5 py-16 md:py-24">
                    <Link
                        href={show(featured.slug)}
                        data-reveal
                        className="group grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center"
                    >
                        {featured.image && (
                            <img
                                src={featured.image}
                                alt={featured.imageAlt ?? featured.title}
                                className="aspect-[16/10] w-full rounded-[2rem] object-cover"
                            />
                        )}
                        <div>
                            <h2 className="font-display text-3xl leading-tight tracking-tight transition-colors group-hover:text-moss md:text-5xl">
                                {featured.title}
                            </h2>
                            {featured.excerpt && (
                                <p className="mt-4 max-w-xl text-base leading-relaxed text-ink/70">
                                    {featured.excerpt}
                                </p>
                            )}
                            <p className="mt-4 text-sm text-ink/55">
                                {featured.unit}
                                {featured.unit && featured.date && ' · '}
                                {featured.date && formatDate(featured.date)}
                            </p>
                            <span className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-forest">
                                Baca berita
                                <ArrowRight
                                    className="size-4"
                                    aria-hidden="true"
                                />
                            </span>
                        </div>
                    </Link>
                </section>
            )}

            <section className="bg-paper">
                <div className="mx-auto max-w-6xl px-5 py-16 md:py-24">
                    <h2 className="font-display text-2xl leading-tight tracking-tight md:text-3xl">
                        Berita lainnya
                    </h2>

                    {source.length === 0 ? (
                        <p className="mt-8 text-sm text-ink/60">
                            Belum ada berita.
                        </p>
                    ) : (
                        <ul className="mt-8">
                            {rest.map((post) => (
                                <li key={post.slug} data-reveal>
                                    <Link
                                        href={show(post.slug)}
                                        className="group grid grid-cols-[1fr_88px] gap-5 py-7 sm:grid-cols-[1fr_200px] sm:gap-8"
                                    >
                                        <div>
                                            <h3 className="font-display text-xl leading-tight tracking-tight transition-colors group-hover:text-moss sm:text-2xl">
                                                {post.title}
                                            </h3>
                                            {post.excerpt && (
                                                <p className="mt-2 line-clamp-2 max-w-2xl text-base leading-relaxed text-ink/65">
                                                    {post.excerpt}
                                                </p>
                                            )}
                                            <p className="mt-2 text-sm text-ink/55">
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
                                        {post.image && (
                                            <img
                                                src={post.image}
                                                alt={
                                                    post.imageAlt ?? post.title
                                                }
                                                loading="lazy"
                                                className="aspect-[4/3] w-full rounded-2xl object-cover sm:aspect-[16/10]"
                                            />
                                        )}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}

                    <PortalPagination pagination={pagination} />
                </div>
            </section>
        </div>
    );
}

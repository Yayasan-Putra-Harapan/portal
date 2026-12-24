import { Head } from '@inertiajs/react';
import { useRef } from 'react';
import { NewsCard, newsTone } from '@/components/portal/news-card';
import { PageHero } from '@/components/portal/page-hero';
import { PortalPagination } from '@/components/portal/pagination';
import { EmptyState } from '@/components/portal/portal-blocks';
import { UnitFilter, type UnitOption } from '@/components/portal/unit-filter';
import { useReveal } from '@/lib/gsap';
import { container } from '@/lib/portal-ui';
import { cn } from '@/lib/utils';
import { index as beritaIndex } from '@/routes/public/berita';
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

    const sorted = [...posts].sort((a, b) =>
        (b.date ?? '').localeCompare(a.date ?? ''),
    );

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

            <section className={cn(container, 'py-12 md:py-16')}>
                <UnitFilter
                    units={units}
                    current={unitId}
                    url={beritaIndex.url()}
                />

                <div className="mt-8">
                    {sorted.length === 0 ? (
                        <EmptyState>
                            {unitId === null
                                ? 'Belum ada berita.'
                                : 'Belum ada berita untuk unit ini. Coba pilih “Semua unit”.'}
                        </EmptyState>
                    ) : (
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {sorted.map((post, index) => (
                                <NewsCard
                                    key={post.slug}
                                    post={post}
                                    tone={newsTone(index)}
                                    featured={index === 0}
                                    headingLevel="h2"
                                />
                            ))}
                        </div>
                    )}
                </div>

                <PortalPagination pagination={pagination} />
            </section>
        </div>
    );
}

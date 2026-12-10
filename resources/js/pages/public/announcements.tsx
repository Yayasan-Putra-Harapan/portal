import { Head, Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { useRef } from 'react';
import { PageHero } from '@/components/portal/page-hero';
import { announcements, formatDate } from '@/data/portal';
import { useReveal } from '@/lib/gsap';
import { show } from '@/routes/public/pengumuman';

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

const fallback: PostCard[] = [...announcements]
    .map((post) => ({
        slug: post.slug,
        title: post.title,
        unit: post.unit,
        date: post.date,
        excerpt: post.excerpt,
        pinned: Boolean(post.pinned),
    }))
    .sort((a, b) => {
        if (a.pinned !== b.pinned) {
            return a.pinned ? -1 : 1;
        }

        return (b.date ?? '').localeCompare(a.date ?? '');
    });

export default function PublicAnnouncements({ posts }: { posts: DbPost[] }) {
    const scope = useRef<HTMLDivElement>(null);

    useReveal(scope);

    const source: PostCard[] =
        posts.length > 0
            ? posts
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
                  })
            : fallback;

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

            <section className="mx-auto max-w-6xl px-5 py-16 md:py-24">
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
            </section>
        </div>
    );
}

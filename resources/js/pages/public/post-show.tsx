import { Head, Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { useRef } from 'react';
import { formatDate } from '@/data/portal';
import { PortalMotif } from '@/components/portal/portal-motif';
import { MoreLink } from '@/components/portal/portal-blocks';
import { useReveal } from '@/lib/gsap';
import { container, heading } from '@/lib/portal-ui';
import { cn } from '@/lib/utils';
import {
    index as beritaIndex,
    show as beritaShow,
} from '@/routes/public/berita';
import {
    index as pengumumanIndex,
    show as pengumumanShow,
} from '@/routes/public/pengumuman';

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
    body_html?: string;
};

type Props = {
    slug: string;
    kind: 'berita' | 'pengumuman';
    post: DbPost | null;
    related: DbPost[];
};

export default function PublicPostShow({ kind, post, related }: Props) {
    const scope = useRef<HTMLDivElement>(null);

    useReveal(scope);

    if (!post) {
        return (
            <>
                <Head title="Halaman tidak ditemukan" />
                <section className={cn(container, 'py-24 md:py-32')}>
                    <h1 className={heading}>Halaman tidak ditemukan.</h1>
                    <p className="mt-5 max-w-xl text-lg leading-relaxed">
                        Tautan yang Anda buka mungkin sudah dipindahkan atau
                        tidak pernah ada.
                    </p>
                    <div className="mt-8 flex flex-wrap gap-7">
                        <MoreLink href={beritaIndex()}>Lihat berita</MoreLink>
                        <MoreLink href={pengumumanIndex()}>
                            Lihat pengumuman
                        </MoreLink>
                    </div>
                </section>
            </>
        );
    }

    const isAnnouncement = kind === 'pengumuman';
    const backHref = isAnnouncement ? pengumumanIndex() : beritaIndex();
    const backLabel = isAnnouncement ? 'Semua pengumuman' : 'Semua berita';
    const meta = [post.unit, post.date && formatDate(post.date)]
        .filter(Boolean)
        .join(', ');

    return (
        <div ref={scope}>
            <Head title={post.title}>
                <meta name="description" content={post.excerpt ?? ''} />
            </Head>

            <article>
                <header
                    className={cn(
                        'relative isolate overflow-hidden',
                        isAnnouncement
                            ? 'bg-kunyit text-nila'
                            : 'bg-laut text-white',
                    )}
                >
                    <PortalMotif
                        variant="khatam"
                        className="-z-10 opacity-[0.08]"
                    />
                    <div
                        className={cn(
                            container,
                            'pt-8 md:pt-10',
                            post.image ? 'pb-36 md:pb-52' : 'pb-14 md:pb-20',
                        )}
                    >
                        <Link
                            href={backHref}
                            className="inline-flex items-center gap-2 py-1 text-base font-semibold underline-offset-4 hover:underline"
                        >
                            <ArrowLeft className="size-4" aria-hidden="true" />
                            {backLabel}
                        </Link>
                        <h1 className="mt-10 max-w-5xl font-kufi text-[clamp(2rem,4.6vw,4rem)] leading-[1.1] font-bold tracking-tight break-words">
                            {post.title}
                        </h1>
                        {meta && <p className="mt-6 text-lg">{meta}</p>}
                    </div>
                </header>

                <div className={container}>
                    {post.image && (
                        <img
                            src={post.image}
                            alt={post.image_alt ?? post.title}
                            className="relative -mt-24 aspect-[16/9] w-full rounded-2xl bg-abu object-cover md:-mt-36"
                        />
                    )}

                    <div className="grid gap-14 py-14 md:py-20 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-20">
                        <div className="max-w-[44rem] min-w-0">
                            {post.body_html ? (
                                <div
                                    className="prose-portal text-lg!"
                                    dangerouslySetInnerHTML={{
                                        __html: post.body_html,
                                    }}
                                />
                            ) : (
                                <p className="text-lg leading-relaxed">
                                    {post.excerpt}
                                </p>
                            )}
                        </div>

                        <aside>
                            {related.length > 0 && (
                                <>
                                    <h2 className="font-kufi text-xl font-bold">
                                        Informasi lain
                                    </h2>
                                    <ul className="mt-5 border-t-2 border-nila">
                                        {related.map((item) => (
                                            <li
                                                key={item.slug}
                                                className="border-b border-abu"
                                            >
                                                <Link
                                                    href={
                                                        isAnnouncement
                                                            ? pengumumanShow(
                                                                  item.slug,
                                                              )
                                                            : beritaShow(
                                                                  item.slug,
                                                              )
                                                    }
                                                    className="group block py-5"
                                                >
                                                    {item.date && (
                                                        <span className="block text-[15px] text-nila/80">
                                                            {formatDate(
                                                                item.date,
                                                                'short',
                                                            )}
                                                        </span>
                                                    )}
                                                    <span className="mt-1 block text-lg leading-snug font-semibold underline-offset-4 group-hover:underline">
                                                        {item.title}
                                                    </span>
                                                </Link>
                                            </li>
                                        ))}
                                    </ul>
                                </>
                            )}
                            <div className="mt-6">
                                <MoreLink href={backHref}>{backLabel}</MoreLink>
                            </div>
                        </aside>
                    </div>
                </div>
            </article>
        </div>
    );
}

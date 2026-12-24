import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useRef } from 'react';
import { formatDate } from '@/data/portal';
import { useReveal } from '@/lib/gsap';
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
                <section className="mx-auto max-w-6xl px-5 py-24 md:py-32">
                    <h1 className="font-display text-4xl tracking-tight md:text-6xl">
                        Halaman tidak ditemukan.
                    </h1>
                    <p className="mt-4 max-w-xl text-base leading-relaxed text-ink/70">
                        Tautan yang Anda buka mungkin sudah dipindahkan atau
                        tidak pernah ada.
                    </p>
                    <div className="mt-8 flex flex-wrap gap-4 text-sm">
                        <Link
                            href={beritaIndex()}
                            className="font-medium text-forest underline decoration-brass underline-offset-4"
                        >
                            Lihat berita
                        </Link>
                        <Link
                            href={pengumumanIndex()}
                            className="font-medium text-forest underline decoration-brass underline-offset-4"
                        >
                            Lihat pengumuman
                        </Link>
                    </div>
                </section>
            </>
        );
    }

    const resolved: DbPost = post;
    const isAnnouncement = kind === 'pengumuman';
    const backHref = isAnnouncement ? pengumumanIndex() : beritaIndex();
    const backLabel = isAnnouncement ? 'Semua pengumuman' : 'Semua berita';
    const relatedItems: DbPost[] = related;
    const bodyHtml = post.body_html;

    return (
        <div ref={scope}>
            <Head title={resolved.title}>
                <meta name="description" content={resolved.excerpt ?? ''} />
            </Head>

            <article className="mx-auto max-w-6xl px-5 py-14 md:py-20">
                <Link
                    href={backHref}
                    className="inline-flex items-center gap-2 text-sm text-ink/60 transition-colors hover:text-ink"
                >
                    <ArrowLeft className="size-4" aria-hidden="true" />
                    {backLabel}
                </Link>

                <header className="mt-8 max-w-4xl">
                    <p className="text-sm text-ink/55">
                        {resolved.unit}
                        {resolved.unit &&
                            formatDate(resolved.date ?? '') &&
                            ' · '}
                        {resolved.date && formatDate(resolved.date)}
                    </p>
                    <h1 className="mt-3 font-display text-4xl leading-[1.05] tracking-tight md:text-6xl">
                        {resolved.title}
                    </h1>
                    {resolved.excerpt && (
                        <p className="mt-6 max-w-2xl text-base leading-relaxed text-ink/70 md:text-lg">
                            {resolved.excerpt}
                        </p>
                    )}
                </header>

                {resolved.image && (
                    <figure className="mt-10" data-reveal>
                        <img
                            src={resolved.image}
                            alt={resolved.image_alt ?? resolved.title}
                            className="aspect-[16/9] w-full rounded-[2rem] object-cover"
                        />
                    </figure>
                )}

                <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_280px] lg:gap-16">
                    {bodyHtml && (
                        <div
                            className="prose-portal max-w-2xl"
                            dangerouslySetInnerHTML={{ __html: bodyHtml }}
                        />
                    )}

                    <aside className="lg:pt-1">
                        <p className="text-sm font-medium">Informasi lain</p>
                        <ul className="mt-4 space-y-4 text-sm">
                            {relatedItems.map((item) => {
                                const href = isAnnouncement
                                    ? pengumumanShow(item.slug)
                                    : beritaShow(item.slug);

                                return (
                                    <li key={item.slug}>
                                        <Link
                                            href={href}
                                            className="group block"
                                        >
                                            <span className="block text-sm text-ink/50">
                                                {item.date &&
                                                    formatDate(
                                                        item.date,
                                                        'short',
                                                    )}
                                            </span>
                                            <span className="mt-1 block leading-snug transition-colors group-hover:text-moss">
                                                {item.title}
                                            </span>
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>

                        <Link
                            href={backHref}
                            className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-forest underline decoration-brass underline-offset-4"
                        >
                            {backLabel}
                            <ArrowRight className="size-4" aria-hidden="true" />
                        </Link>
                    </aside>
                </div>
            </article>
        </div>
    );
}

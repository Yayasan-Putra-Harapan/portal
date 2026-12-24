import { Link } from '@inertiajs/react';
import { PortalImage } from '@/components/portal/portal-image';
import { formatDate } from '@/data/portal';
import { cn } from '@/lib/utils';
import { show as beritaShow } from '@/routes/public/berita';

export type NewsCardPost = {
    slug: string;
    title: string;
    unit: string | null;
    date: string | null;
    image: string | null;
    image_alt: string | null;
    excerpt: string | null;
};

/** Card colours for news without a photo, repeated in order. */
const newsTones = [
    'bg-laut text-white',
    'bg-kunyit text-nila',
    'bg-nila text-white',
];

export const newsTone = (index: number): string =>
    newsTones[index % newsTones.length];

export function NewsCard({
    post,
    tone,
    featured = false,
    headingLevel: Heading = 'h3',
}: {
    post: NewsCardPost;
    tone: string;
    featured?: boolean;
    headingLevel?: 'h2' | 'h3';
}) {
    const meta = [post.unit, post.date && formatDate(post.date)]
        .filter(Boolean)
        .join(', ');

    return (
        <Link
            href={beritaShow(post.slug)}
            data-reveal
            className={cn(
                'group relative isolate flex flex-col overflow-hidden rounded-2xl',
                tone,
                featured
                    ? 'min-h-[20rem] md:col-span-2 md:min-h-[24rem]'
                    : 'min-h-[12rem] md:min-h-[17rem]',
            )}
        >
            {post.image ? (
                <PortalImage
                    sizes={
                        featured
                            ? '(min-width: 1312px) 870px, 92vw'
                            : '(min-width: 1024px) 42vw, (min-width: 768px) 62vw, 124vw'
                    }
                    src={post.image}
                    alt={post.image_alt ?? post.title}
                    loading="lazy"
                    className={cn(
                        'w-full object-cover',
                        featured ? 'aspect-[21/9]' : 'aspect-[16/9]',
                    )}
                />
            ) : (
                <span
                    aria-hidden="true"
                    className={cn(
                        'khatam absolute -z-10 bg-current opacity-10 transition-transform duration-700 group-hover:rotate-45 motion-reduce:transition-none',
                        featured
                            ? '-top-24 -right-24 size-96'
                            : '-top-14 -right-14 size-52',
                    )}
                />
            )}
            <div className="flex flex-1 flex-col p-6 md:p-8">
                <p className="text-[15px]">{meta}</p>
                <Heading
                    className={cn(
                        'mt-auto pt-10 font-kufi leading-[1.2] font-bold decoration-2 underline-offset-4 group-hover:underline',
                        featured
                            ? 'max-w-2xl text-2xl md:text-4xl'
                            : 'text-lg md:text-xl',
                    )}
                >
                    {post.title}
                </Heading>
                {featured && post.excerpt && (
                    <p className="mt-4 line-clamp-3 max-w-2xl text-base leading-relaxed">
                        {post.excerpt}
                    </p>
                )}
            </div>
        </Link>
    );
}

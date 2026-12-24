import { Head } from '@inertiajs/react';
import { useRef } from 'react';
import { PortalGallery, type GalleryItem } from '@/components/portal/gallery';
import { PageHero } from '@/components/portal/page-hero';
import { EmptyState } from '@/components/portal/portal-blocks';
import { useReveal } from '@/lib/gsap';
import { container } from '@/lib/portal-ui';
import { cn } from '@/lib/utils';

export default function PublicGallery({ items }: { items: GalleryItem[] }) {
    const scope = useRef<HTMLDivElement>(null);

    useReveal(scope);

    return (
        <div ref={scope}>
            <Head title="Galeri">
                <meta
                    name="description"
                    content="Galeri foto dan video kegiatan Yayasan Pendidikan Islam Putra Harapan Purwokerto."
                />
            </Head>

            <PageHero
                title="Galeri Putra Harapan."
                lead="Kumpulan foto dan video kegiatan belajar, prestasi, dan kebersamaan di lingkungan Putra Harapan."
            />

            <section className={cn(container, 'py-12 md:py-16')}>
                {items.length > 0 ? (
                    <PortalGallery items={items} />
                ) : (
                    <EmptyState>
                        Belum ada foto atau video di galeri.
                    </EmptyState>
                )}
            </section>
        </div>
    );
}

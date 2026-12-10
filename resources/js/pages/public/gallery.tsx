import { Head } from '@inertiajs/react';
import { useRef } from 'react';
import { PortalGallery, type GalleryItem } from '@/components/portal/gallery';
import { PageHero } from '@/components/portal/page-hero';
import { useReveal } from '@/lib/gsap';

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

            <section className="mx-auto max-w-6xl px-5 py-16 md:py-24">
                {items.length > 0 ? (
                    <PortalGallery items={items} />
                ) : (
                    <p className="text-base text-ink/60">
                        Belum ada foto atau video di galeri.
                    </p>
                )}
            </section>
        </div>
    );
}

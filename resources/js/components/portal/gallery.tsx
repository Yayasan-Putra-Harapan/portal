import { Play } from 'lucide-react';
import { PortalImage } from '@/components/portal/portal-image';
import { useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';

export type GalleryItem =
    | { type: 'image'; src: string; alt: string; caption?: string }
    | { type: 'video'; youtubeId: string; title: string; caption?: string };

type Props = {
    items: GalleryItem[];
    id?: string;
};

export function PortalGallery({ items }: Props) {
    const [active, setActive] = useState<GalleryItem | null>(null);

    return (
        <>
            <div className="grid grid-flow-dense grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
                {items.map((item, index) => (
                    <button
                        key={`${item.type}-${index}`}
                        type="button"
                        data-reveal
                        onClick={() => setActive(item)}
                        aria-label={
                            item.type === 'video'
                                ? `Putar video: ${item.title}`
                                : `Perbesar gambar: ${item.alt}`
                        }
                        className={
                            'group relative overflow-hidden rounded-2xl bg-abu text-nila ' +
                            (index === 0 ? 'col-span-2 md:row-span-2' : '')
                        }
                    >
                        {item.type === 'image' ? (
                            <PortalImage
                                sizes={
                                    index === 0
                                        ? '(min-width: 1312px) 1180px, 165vw'
                                        : '(min-width: 1312px) 560px, (min-width: 768px) 43vw, 83vw'
                                }
                                src={item.src}
                                alt={item.alt}
                                loading="lazy"
                                className={`w-full object-cover transition-transform duration-700 group-hover:scale-105 ${
                                    index === 0
                                        ? 'aspect-[4/3] md:aspect-auto md:h-full'
                                        : 'aspect-[4/3]'
                                }`}
                            />
                        ) : (
                            <>
                                <img
                                    src={`https://i.ytimg.com/vi/${item.youtubeId}/hqdefault.jpg`}
                                    alt={item.title}
                                    loading="lazy"
                                    className={`w-full object-cover brightness-90 transition-transform duration-700 group-hover:scale-105 ${
                                        index === 0
                                            ? 'aspect-[4/3] md:aspect-auto md:h-full'
                                            : 'aspect-[4/3]'
                                    }`}
                                />
                                <span className="absolute inset-0 grid place-items-center">
                                    <span className="grid size-14 place-items-center rounded-full bg-kunyit text-nila transition-transform group-hover:scale-110">
                                        <Play className="size-6 translate-x-0.5 fill-current" />
                                    </span>
                                </span>
                            </>
                        )}
                    </button>
                ))}
            </div>

            <GalleryLightbox item={active} onClose={() => setActive(null)} />
        </>
    );
}

/** Dialog that shows one gallery photo or video at full size. */
export function GalleryLightbox({
    item: active,
    onClose,
}: {
    item: GalleryItem | null;
    onClose: () => void;
}) {
    return (
        <Dialog
            open={active !== null}
            onOpenChange={(open) => !open && onClose()}
        >
            <DialogContent className="max-w-4xl gap-3 border-nila bg-nila p-3 text-white sm:max-w-4xl">
                {active?.type === 'video' && (
                    <>
                        <DialogTitle className="px-1 text-sm font-medium">
                            {active.title}
                        </DialogTitle>
                        <DialogDescription className="sr-only">
                            {active.caption ?? active.title}
                        </DialogDescription>
                        <div className="aspect-video w-full overflow-hidden rounded-lg bg-black">
                            <iframe
                                src={`https://www.youtube.com/embed/${active.youtubeId}?autoplay=1&rel=0`}
                                title={active.title}
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                                className="size-full"
                            />
                        </div>
                    </>
                )}

                {active?.type === 'image' && (
                    <>
                        <DialogTitle className="sr-only">
                            {active.alt}
                        </DialogTitle>
                        <DialogDescription className="sr-only">
                            {active.caption ?? active.alt}
                        </DialogDescription>
                        <img
                            src={active.src}
                            alt={active.alt}
                            className="max-h-[80vh] w-full rounded-lg object-contain"
                        />
                        {active.caption && (
                            <p className="px-1 pb-1 text-base text-white/90">
                                {active.caption}
                            </p>
                        )}
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}

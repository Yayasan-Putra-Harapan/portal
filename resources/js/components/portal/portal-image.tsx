import { useState } from 'react';
import { imageSrcSet } from '@/lib/image-variants';

/**
 * Photo in the lightest size that fits. `sizes` tells the browser how wide the
 * whole photo is drawn, including parts that `object-cover` crops away; when a variant is missing, the original is shown instead.
 */
export function PortalImage({
    src,
    sizes,
    alt,
    ...props
}: React.ComponentProps<'img'> & { src: string; sizes: string; alt: string }) {
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const srcSet = failedSrc === src ? undefined : imageSrcSet(src);

    return (
        <img
            {...props}
            alt={alt}
            sizes={srcSet && sizes}
            srcSet={srcSet}
            src={src}
            onError={() => setFailedSrc(src)}
        />
    );
}

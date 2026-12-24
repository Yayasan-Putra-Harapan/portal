/** Widths made by `CoverImageService::VARIANT_WIDTHS`; keep both in step. */
const variantWidths = [480, 800, 1200] as const;

type VariantWidth = (typeof variantWidths)[number];

/** Photos kept by the portal itself; photos from Humas have no variants. */
const managedPhoto =
    /^(\/(?:images\/portal|storage\/(?:covers|gallery|units))\/.+)\.(?:jpe?g|png|webp)$/i;

/** Uploads arrive with the portal's own address in front. */
const localPath = (src: string): string =>
    src.startsWith(`${window.location.origin}/`)
        ? src.slice(window.location.origin.length)
        : src;

/** WebP copy of a photo at the given width, or the photo itself. */
export function imageVariant(src: string, width: VariantWidth): string {
    return localPath(src).replace(managedPhoto, `$1-${width}.webp`);
}

export function imageSrcSet(src: string): string | undefined {
    return managedPhoto.test(localPath(src))
        ? variantWidths
              .map((width) => `${imageVariant(src, width)} ${width}w`)
              .join(', ')
        : undefined;
}

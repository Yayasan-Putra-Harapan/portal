export type GalleryRow = {
    id: number;
    type: 'image' | 'video';
    title: string;
    caption: string | null;
    image_url: string | null;
    youtube_id: string | null;
    thumbnail: string | null;
    is_published: boolean;
    sort_order: number;
    updated_at: string | null;
};

export type GalleryPaginator = {
    data: GalleryRow[];
    total: number;
    from: number | null;
    to: number | null;
    prev_page_url: string | null;
    next_page_url: string | null;
};

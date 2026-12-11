import { Head, router } from '@inertiajs/react';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { GalleryForm } from '@/components/admin/gallery-form';
import { Button } from '@/components/ui/button';
import { destroy, index, update } from '@/routes/admin/gallery';
import type { GalleryRow } from '@/types/gallery';

export default function AdminGalleryEdit({ item }: { item: GalleryRow }) {
    const remove = () => {
        if (
            window.confirm(
                `Hapus "${item.title}" dari galeri? Tindakan ini tidak bisa dibatalkan.`,
            )
        ) {
            router.delete(destroy.url(item.id));
        }
    };

    return (
        <>
            <Head title={`Edit ${item.title}`} />
            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-2">
                        <a
                            href={index.url()}
                            className="inline-flex items-center gap-1.5 text-sm text-subtle transition-colors hover:text-heading"
                        >
                            <ArrowLeft className="size-4" />
                            Kembali
                        </a>
                        <h1 className="font-display text-2xl tracking-tight text-heading">
                            Edit Item Galeri
                        </h1>
                    </div>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={remove}
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                        <Trash2 className="size-3.5" />
                        Hapus
                    </Button>
                </div>

                <GalleryForm
                    action={update.url(item.id)}
                    method="put"
                    cancelHref={index.url()}
                    submitLabel="Perbarui"
                    item={item}
                />
            </div>
        </>
    );
}

AdminGalleryEdit.layout = {
    breadcrumbs: [
        { title: 'Galeri', href: index() },
        { title: 'Edit', href: index() },
    ],
};

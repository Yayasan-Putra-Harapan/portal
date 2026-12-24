import { Head, router } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
import { GalleryForm } from '@/components/admin/gallery-form';
import { AdminPage, PageHeader } from '@/components/admin/kit';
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
            <AdminPage>
                <PageHeader title="Edit item galeri">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={remove}
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                        <Trash2 />
                        Hapus
                    </Button>
                </PageHeader>
                <GalleryForm
                    action={update.url(item.id)}
                    method="put"
                    cancelHref={index.url()}
                    submitLabel="Simpan perubahan"
                    item={item}
                />
            </AdminPage>
        </>
    );
}

AdminGalleryEdit.layout = {
    breadcrumbs: [
        { title: 'Galeri', href: index() },
        { title: 'Edit', href: index() },
    ],
};

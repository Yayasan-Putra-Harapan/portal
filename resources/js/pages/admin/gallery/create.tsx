import { Head } from '@inertiajs/react';
import { GalleryForm } from '@/components/admin/gallery-form';
import { AdminPage, PageHeader } from '@/components/admin/kit';
import { create, index, store } from '@/routes/admin/gallery';

export default function AdminGalleryCreate() {
    return (
        <>
            <Head title="Tambah Item Galeri" />
            <AdminPage>
                <PageHeader title="Tambah foto atau video" />
                <GalleryForm
                    action={store.url()}
                    method="post"
                    cancelHref={index.url()}
                    submitLabel="Simpan"
                />
            </AdminPage>
        </>
    );
}

AdminGalleryCreate.layout = {
    breadcrumbs: [
        { title: 'Galeri', href: index() },
        { title: 'Tambah', href: create() },
    ],
};

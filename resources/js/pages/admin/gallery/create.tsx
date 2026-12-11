import { Head } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { GalleryForm } from '@/components/admin/gallery-form';
import { create, index, store } from '@/routes/admin/gallery';

export default function AdminGalleryCreate() {
    return (
        <>
            <Head title="Tambah Item Galeri" />
            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
                <div className="space-y-2">
                    <a
                        href={index.url()}
                        className="inline-flex items-center gap-1.5 text-sm text-subtle transition-colors hover:text-heading"
                    >
                        <ArrowLeft className="size-4" />
                        Kembali
                    </a>
                    <h1 className="font-display text-2xl tracking-tight text-heading">
                        Tambah Item Galeri
                    </h1>
                </div>

                <GalleryForm
                    action={store.url()}
                    method="post"
                    cancelHref={index.url()}
                    submitLabel="Simpan"
                />
            </div>
        </>
    );
}

AdminGalleryCreate.layout = {
    breadcrumbs: [
        { title: 'Galeri', href: index() },
        { title: 'Tambah', href: create() },
    ],
};

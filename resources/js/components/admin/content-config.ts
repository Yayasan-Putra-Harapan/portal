import { type FieldDescriptor } from '@/components/admin/content-form';
import type { Row } from '@/components/admin/content-pages';
import {
    index as newsIndex,
    create as newsCreate,
    store as newsStore,
    edit as newsEdit,
    update as newsUpdate,
    destroy as newsDestroy,
} from '@/routes/admin/news';
import {
    index as annIndex,
    create as annCreate,
    store as annStore,
    edit as annEdit,
    update as annUpdate,
    destroy as annDestroy,
} from '@/routes/admin/announcements';
import {
    index as agendaIndex,
    create as agendaCreate,
    store as agendaStore,
    edit as agendaEdit,
    update as agendaUpdate,
    destroy as agendaDestroy,
} from '@/routes/admin/agenda';
import {
    index as faqIndex,
    create as faqCreate,
    store as faqStore,
    edit as faqEdit,
    update as faqUpdate,
    destroy as faqDestroy,
} from '@/routes/admin/faqs';
import {
    index as programIndex,
    create as programCreate,
    store as programStore,
    edit as programEdit,
    update as programUpdate,
    destroy as programDestroy,
} from '@/routes/admin/programs';
import {
    index as profileIndex,
    create as profileCreate,
    store as profileStore,
    edit as profileEdit,
    update as profileUpdate,
    destroy as profileDestroy,
} from '@/routes/admin/profile';

export type TypeConfig = {
    label: string;
    hasCover: boolean;
    extras: FieldDescriptor[];
    routes: {
        indexUrl: (
            query?: Record<
                string,
                string | number | boolean | null | undefined
            >,
        ) => string;
        createUrl: string;
        storeUrl: string;
        editUrl: (id: number) => string;
        updateUrl: (id: number) => string;
        destroyUrl: (id: number) => string;
        publicUrl?: (row: Row) => string | null;
    };
    subtitle?: (row: Row) => string | null;
};

const uk = (row: Row) => {
    const value = [row.unit, row.section].find(
        (item) => typeof item === 'string' && item.length > 0,
    );

    return (value as string | undefined) ?? null;
};

export const newsConfig: TypeConfig = {
    label: 'Berita',
    hasCover: true,
    extras: [
        {
            name: 'unit',
            label: 'Unit',
            type: 'text',
            placeholder: 'Yayasan, SD, SMP…',
        },
        {
            name: 'is_pinned',
            label: 'Sematkan',
            type: 'checkbox',
            hint: 'Tampil di atas daftar.',
        },
    ],
    routes: {
        indexUrl: (query) => newsIndex.url({ query }),
        createUrl: newsCreate.url(),
        storeUrl: newsStore.url(),
        editUrl: (id) => newsEdit.url(id),
        updateUrl: (id) => newsUpdate.url(id),
        destroyUrl: (id) => newsDestroy.url(id),
        publicUrl: (row) => `/berita/${row.slug}`,
    },
    subtitle: uk,
};

export const announcementConfig: TypeConfig = {
    label: 'Pengumuman',
    hasCover: false,
    extras: [
        {
            name: 'unit',
            label: 'Unit',
            type: 'text',
            placeholder: 'Yayasan, SD, SMP…',
        },
        {
            name: 'is_pinned',
            label: 'Sematkan',
            type: 'checkbox',
            hint: 'Tampil di atas daftar.',
        },
        {
            name: 'expires_at',
            label: 'Berlaku sampai',
            type: 'datetime',
            hint: 'Kosongkan jika tidak kedaluwarsa.',
        },
    ],
    routes: {
        indexUrl: (query) => annIndex.url({ query }),
        createUrl: annCreate.url(),
        storeUrl: annStore.url(),
        editUrl: (id) => annEdit.url(id),
        updateUrl: (id) => annUpdate.url(id),
        destroyUrl: (id) => annDestroy.url(id),
        publicUrl: (row) => `/pengumuman/${row.slug}`,
    },
    subtitle: uk,
};

export const agendaConfig: TypeConfig = {
    label: 'Agenda',
    hasCover: false,
    extras: [
        {
            name: 'unit',
            label: 'Unit',
            type: 'text',
            placeholder: 'Yayasan, SD, SMP…',
        },
        { name: 'event_starts_at', label: 'Mulai', type: 'datetime' },
        {
            name: 'event_ends_at',
            label: 'Selesai',
            type: 'datetime',
            hint: 'Opsional.',
        },
        {
            name: 'event_location',
            label: 'Lokasi',
            type: 'text',
            placeholder: 'Aula, lapangan, daring…',
        },
    ],
    routes: {
        indexUrl: (query) => agendaIndex.url({ query }),
        createUrl: agendaCreate.url(),
        storeUrl: agendaStore.url(),
        editUrl: (id) => agendaEdit.url(id),
        updateUrl: (id) => agendaUpdate.url(id),
        destroyUrl: (id) => agendaDestroy.url(id),
    },
    subtitle: uk,
};

export const programConfig: TypeConfig = {
    label: 'Program',
    hasCover: false,
    extras: [
        {
            name: 'unit',
            label: 'Jenjang',
            type: 'chips',
            hint: 'Pilih satu atau lebih jenjang. Tampil di bawah judul program.',
        },
        {
            name: 'sort_order',
            label: 'Urutan tampil',
            type: 'number',
            min: 0,
            max: 9999,
            hint: 'Angka kecil tampil lebih dahulu di portal.',
        },
    ],
    routes: {
        indexUrl: (query) => programIndex.url({ query }),
        createUrl: programCreate.url(),
        storeUrl: programStore.url(),
        editUrl: (id) => programEdit.url(id),
        updateUrl: (id) => programUpdate.url(id),
        destroyUrl: (id) => programDestroy.url(id),
    },
    subtitle: (row) => {
        const unit =
            typeof row.unit === 'string' && row.unit.length > 0
                ? row.unit
                : null;
        const sortOrder = row.sort_order;
        const order =
            typeof sortOrder === 'number' || typeof sortOrder === 'string'
                ? `Urutan ${sortOrder}`
                : null;

        return [unit, order].filter(Boolean).join(' · ') || null;
    },
};

export const profileConfig: TypeConfig = {
    label: 'Profil',
    hasCover: false,
    extras: [
        {
            name: 'section',
            label: 'Bagian',
            type: 'text',
            placeholder: 'sejarah, visi-misi, sambutan…',
        },
        {
            name: 'sort_order',
            label: 'Urutan',
            type: 'number',
            min: 0,
            max: 9999,
        },
    ],
    routes: {
        indexUrl: (query) => profileIndex.url({ query }),
        createUrl: profileCreate.url(),
        storeUrl: profileStore.url(),
        editUrl: (id) => profileEdit.url(id),
        updateUrl: (id) => profileUpdate.url(id),
        destroyUrl: (id) => profileDestroy.url(id),
    },
    subtitle: uk,
};

export const faqConfig: TypeConfig = {
    label: 'FAQ',
    hasCover: false,
    extras: [],
    routes: {
        indexUrl: (query) => faqIndex.url({ query }),
        createUrl: faqCreate.url(),
        storeUrl: faqStore.url(),
        editUrl: (id) => faqEdit.url(id),
        updateUrl: (id) => faqUpdate.url(id),
        destroyUrl: (id) => faqDestroy.url(id),
    },
};

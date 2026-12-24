import { home } from '@/routes';
import { index as beritaIndex } from '@/routes/public/berita';
import { index as pengumumanIndex } from '@/routes/public/pengumuman';
import { show as feedbackShow } from '@/routes/public/feedback';
import { index as surveyIndex } from '@/actions/App/Http/Controllers/Public/SurveyController';
import {
    agenda,
    contact,
    galeri,
    profil,
    program,
    units as unitsPage,
} from '@/routes/public';

type NavHref = ReturnType<typeof home>;
export type NavLink = {
    label: string;
    href: NavHref;
    match: string;
    description?: string;
};
export type NavGroup = {
    label: string;
    items: NavLink[];
    showsUnits?: boolean;
};
export type NavEntry = NavLink | NavGroup;

export const isGroup = (entry: NavEntry): entry is NavGroup => 'items' in entry;

/** Public menu, shared by the header and the footer. */
export const navEntries: NavEntry[] = [
    { label: 'Beranda', href: home(), match: '/' },
    {
        label: 'Profil',
        showsUnits: true,
        items: [
            {
                label: 'Tentang Yayasan',
                href: profil(),
                match: '/profil',
                description: 'Visi, misi, nilai, dan pengurus',
            },
            {
                label: 'Jenjang Pendidikan',
                href: unitsPage(),
                match: '/unit-pendidikan',
                description: 'Profil dan kontak setiap jenjang',
            },
            {
                label: 'Program',
                href: program(),
                match: '/program',
                description: 'Program bersama dan ekstrakurikuler',
            },
        ],
    },
    {
        label: 'Informasi',
        items: [
            { label: 'Berita', href: beritaIndex(), match: '/berita' },
            {
                label: 'Pengumuman',
                href: pengumumanIndex(),
                match: '/pengumuman',
            },
            { label: 'Agenda', href: agenda(), match: '/agenda' },
            { label: 'Galeri', href: galeri(), match: '/galeri' },
        ],
    },
    {
        label: 'Layanan',
        items: [
            {
                label: 'Survei Layanan',
                href: surveyIndex(),
                match: '/survei',
            },
            {
                label: 'Kritik & Saran',
                href: feedbackShow(),
                match: '/masukan',
            },
        ],
    },
    { label: 'Kontak', href: contact(), match: '/kontak' },
];

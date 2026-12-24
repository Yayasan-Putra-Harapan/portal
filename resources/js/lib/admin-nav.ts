import {
    CalendarDays,
    GraduationCap,
    Images,
    Landmark,
    LayoutDashboard,
    ListChecks,
    Megaphone,
    MessageCircleQuestion,
    Newspaper,
    Phone,
    School,
    Sparkles,
} from 'lucide-react';
import { dashboard } from '@/routes/admin';
import { index as agendaIndex } from '@/routes/admin/agenda';
import { index as announcementsIndex } from '@/routes/admin/announcements';
import { index as chatQuestionsIndex } from '@/routes/admin/chat-questions';
import { index as faqsIndex } from '@/routes/admin/faqs';
import { index as galleryIndex } from '@/routes/admin/gallery';
import { index as newsIndex } from '@/routes/admin/news';
import { edit as jenjangEdit } from '@/routes/admin/profil/jenjang';
import { edit as kontakEdit } from '@/routes/admin/profil/kontak';
import { edit as tentangEdit } from '@/routes/admin/profil/tentang';
import { index as programsIndex } from '@/routes/admin/programs';
import { index as ragIndex } from '@/routes/admin/rag';
import type { NavItem } from '@/types';

export type AdminNavGroup = { label: string | null; items: NavItem[] };

/** Admin menu, shared by the sidebar and the command palette. */
export const adminNav: AdminNavGroup[] = [
    {
        label: null,
        items: [{ title: 'Dasbor', href: dashboard(), icon: LayoutDashboard }],
    },
    {
        label: 'Konten',
        items: [
            { title: 'Berita', href: newsIndex(), icon: Newspaper },
            {
                title: 'Pengumuman',
                href: announcementsIndex(),
                icon: Megaphone,
            },
            { title: 'Agenda', href: agendaIndex(), icon: CalendarDays },
            { title: 'Galeri', href: galleryIndex(), icon: Images },
        ],
    },
    {
        label: 'Profil',
        items: [
            { title: 'Tentang Yayasan', href: tentangEdit(), icon: Landmark },
            { title: 'Jenjang Pendidikan', href: jenjangEdit(), icon: School },
            { title: 'Program', href: programsIndex(), icon: GraduationCap },
            { title: 'Kontak', href: kontakEdit(), icon: Phone },
        ],
    },
    {
        label: 'Chatbot',
        items: [
            {
                title: 'Pertanyaan Pengunjung',
                href: chatQuestionsIndex(),
                icon: MessageCircleQuestion,
            },
            { title: 'FAQ Chatbot', href: faqsIndex(), icon: ListChecks },
            { title: 'RAG & Indeks', href: ragIndex(), icon: Sparkles },
        ],
    },
];

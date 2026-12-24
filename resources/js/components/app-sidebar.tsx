import { Link } from '@inertiajs/react';
import {
    ArrowUpRight,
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
import AppLogo from '@/components/app-logo';
import { NavFooter } from '@/components/nav-footer';
import { NavMain, type NavGroup } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { index as agendaIndex } from '@/routes/admin/agenda';
import { index as announcementsIndex } from '@/routes/admin/announcements';
import { dashboard } from '@/routes/admin';
import { index as chatQuestionsIndex } from '@/routes/admin/chat-questions';
import { index as faqsIndex } from '@/routes/admin/faqs';
import { index as galleryIndex } from '@/routes/admin/gallery';
import { index as newsIndex } from '@/routes/admin/news';
import { edit as kontakEdit } from '@/routes/admin/profil/kontak';
import { edit as jenjangEdit } from '@/routes/admin/profil/jenjang';
import { edit as tentangEdit } from '@/routes/admin/profil/tentang';
import { index as programsIndex } from '@/routes/admin/programs';
import { index as ragIndex } from '@/routes/admin/rag';
import type { NavItem } from '@/types';

const groups: NavGroup[] = [
    {
        label: 'Ringkasan',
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
        ],
    },
    {
        label: 'Profil',
        items: [
            { title: 'Tentang Yayasan', href: tentangEdit(), icon: Landmark },
            {
                title: 'Jenjang Pendidikan',
                href: jenjangEdit(),
                icon: School,
            },
            { title: 'Program', href: programsIndex(), icon: GraduationCap },
            { title: 'Kontak', href: kontakEdit(), icon: Phone },
        ],
    },
    {
        label: 'Media',
        items: [{ title: 'Galeri', href: galleryIndex(), icon: Images }],
    },
    {
        label: 'Kecerdasan Buatan',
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

const footerNavItems: NavItem[] = [
    {
        title: 'Lihat portal publik',
        href: '/',
        icon: ArrowUpRight,
    },
];

export function AppSidebar() {
    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain groups={groups} />
            </SidebarContent>

            <SidebarFooter>
                <NavFooter items={footerNavItems} className="mt-auto" />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}

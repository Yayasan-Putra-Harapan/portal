import { Link } from '@inertiajs/react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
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
import { adminNav } from '@/lib/admin-nav';
import { dashboard } from '@/routes/admin';

export function AppSidebar() {
    return (
        <Sidebar collapsible="icon">
            <SidebarHeader className="h-12 justify-center border-b border-sidebar-border py-0">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            asChild
                            className="h-10 hover:bg-transparent"
                        >
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent className="gap-1 py-2">
                <NavMain groups={adminNav} />
            </SidebarContent>

            <SidebarFooter className="border-t border-sidebar-border p-1.5">
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}

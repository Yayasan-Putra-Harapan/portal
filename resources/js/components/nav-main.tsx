import { Link } from '@inertiajs/react';
import {
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import type { AdminNavGroup } from '@/lib/admin-nav';
import { toUrl } from '@/lib/utils';
import { dashboard } from '@/routes/admin';

export function NavMain({ groups }: { groups: AdminNavGroup[] }) {
    const { isCurrentUrl, isCurrentOrParentUrl } = useCurrentUrl();

    return groups.map((group) => (
        <SidebarGroup key={group.label ?? 'utama'} className="px-2 py-1">
            {group.label && (
                <SidebarGroupLabel className="h-7">
                    {group.label}
                </SidebarGroupLabel>
            )}
            <SidebarMenu className="gap-px">
                {group.items.map((item) => (
                    <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton
                            asChild
                            // Every admin URL sits under the dashboard's, so
                            // only that one needs an exact match.
                            isActive={
                                toUrl(item.href) === dashboard().url
                                    ? isCurrentUrl(item.href)
                                    : isCurrentOrParentUrl(item.href)
                            }
                            tooltip={{ children: item.title }}
                            className="data-[active=true]:font-semibold data-[active=true]:[&>svg]:text-primary"
                        >
                            <Link href={item.href} prefetch>
                                {item.icon && <item.icon />}
                                <span>{item.title}</span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                ))}
            </SidebarMenu>
        </SidebarGroup>
    ));
}

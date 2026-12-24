import { Link } from '@inertiajs/react';
import type { PropsWithChildren } from 'react';
import { AdminPage, PageHeader } from '@/components/admin/kit';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn, toUrl } from '@/lib/utils';
import { edit as editAppearance } from '@/routes/appearance';
import { edit } from '@/routes/profile';
import type { NavItem } from '@/types';

const sidebarNavItems: NavItem[] = [
    {
        title: 'Profil',
        href: edit(),
    },
    {
        title: 'Tampilan',
        href: editAppearance(),
    },
];

export default function SettingsLayout({ children }: PropsWithChildren) {
    const { isCurrentOrParentUrl } = useCurrentUrl();

    return (
        <AdminPage>
            <PageHeader title="Pengaturan" />
            <nav
                aria-label="Pengaturan"
                className="flex gap-5 border-b border-border"
            >
                {sidebarNavItems.map((item) => {
                    const isActive = isCurrentOrParentUrl(item.href);

                    return (
                        <Link
                            key={toUrl(item.href)}
                            href={item.href}
                            aria-current={isActive ? 'page' : undefined}
                            className={cn(
                                'border-b-2 px-0.5 py-2 text-sm font-medium',
                                isActive
                                    ? 'border-primary text-primary'
                                    : 'border-transparent text-muted-foreground hover:text-foreground',
                            )}
                        >
                            {item.title}
                        </Link>
                    );
                })}
            </nav>
            <div className="max-w-xl">{children}</div>
        </AdminPage>
    );
}

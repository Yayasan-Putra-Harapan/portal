import { ArrowUpRight, Moon, Search, Sun } from 'lucide-react';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { Button } from '@/components/ui/button';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { useAppearance } from '@/hooks/use-appearance';
import { home } from '@/routes';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    const { resolvedAppearance, updateAppearance } = useAppearance();

    const openPalette = () => {
        window.dispatchEvent(new CustomEvent('admin:command-open'));
    };

    return (
        <header className="sticky top-0 z-20 flex h-12 shrink-0 items-center gap-2 border-b border-border bg-background px-3 md:px-4">
            <SidebarTrigger className="size-8 text-muted-foreground" />
            {/* Halaman utama menu sudah punya judul sendiri. */}
            {breadcrumbs.length > 1 && (
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            )}

            <div className="ml-auto flex items-center gap-1">
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={openPalette}
                    className="text-muted-foreground"
                >
                    <Search aria-hidden="true" />
                    <span className="max-md:sr-only">Cari menu</span>
                    <kbd className="font-sans text-xs max-md:hidden">
                        Ctrl K
                    </kbd>
                </Button>
                <Button
                    variant="ghost"
                    size="sm"
                    asChild
                    className="text-muted-foreground"
                >
                    <a href={home().url} target="_blank" rel="noreferrer">
                        <span className="max-md:sr-only">Lihat portal</span>
                        <ArrowUpRight aria-hidden="true" />
                    </a>
                </Button>
                <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted-foreground"
                    onClick={() =>
                        updateAppearance(
                            resolvedAppearance === 'dark' ? 'light' : 'dark',
                        )
                    }
                    aria-label="Ganti mode terang atau gelap"
                    title="Ganti mode terang atau gelap"
                >
                    {/* Lewat CSS: server tidak tahu tema perangkat. */}
                    <Sun className="hidden dark:block" />
                    <Moon className="dark:hidden" />
                </Button>
            </div>
        </header>
    );
}

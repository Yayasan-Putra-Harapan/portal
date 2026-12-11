import { Command, Moon, Sun } from 'lucide-react';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { Button } from '@/components/ui/button';
import { SidebarTrigger } from '@/components/ui/sidebar';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { useAppearance } from '@/hooks/use-appearance';
import { cn } from '@/lib/utils';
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
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-border/70 bg-background/80 px-4 backdrop-blur-md transition-[width,height] group-has-data-[collapsible=icon]/sidebar-wrapper:h-14 md:px-6">
            <div className="flex min-w-0 items-center gap-2">
                <SidebarTrigger className="-ml-1 text-muted-foreground hover:text-foreground" />
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>

            <div className="ml-auto flex items-center gap-1.5">
                <button
                    type="button"
                    onClick={openPalette}
                    className="hidden items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5 text-sm text-muted-foreground shadow-xs transition-colors hover:text-foreground md:flex"
                >
                    <Command className="size-3.5" />
                    <span>Cari atau lompat…</span>
                    <kbd className="ml-4 rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[0.65rem] text-muted-foreground">
                        Ctrl K
                    </kbd>
                </button>

                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-9 text-muted-foreground hover:text-foreground"
                            onClick={() =>
                                updateAppearance(
                                    resolvedAppearance === 'dark'
                                        ? 'light'
                                        : 'dark',
                                )
                            }
                            aria-label="Ganti tema"
                        >
                            <Sun
                                className={cn(
                                    'size-5 transition-all',
                                    resolvedAppearance === 'dark'
                                        ? 'scale-0 -rotate-90 opacity-0'
                                        : 'scale-100 rotate-0 opacity-100',
                                )}
                            />
                            <Moon
                                className={cn(
                                    'absolute size-5 transition-all',
                                    resolvedAppearance === 'dark'
                                        ? 'scale-100 rotate-0 opacity-100'
                                        : 'scale-0 rotate-90 opacity-0',
                                )}
                            />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                        {resolvedAppearance === 'dark'
                            ? 'Mode terang'
                            : 'Mode gelap'}
                    </TooltipContent>
                </Tooltip>
            </div>
        </header>
    );
}

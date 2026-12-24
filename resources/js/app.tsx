import { createInertiaApp, router } from '@inertiajs/react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import PublicLayout from '@/layouts/public-layout';
import SettingsLayout from '@/layouts/settings/layout';

const appName = import.meta.env.VITE_APP_NAME || 'Putra Harapan';

void createInertiaApp({
    // Titles from the server already carry the site name.
    title: (title) =>
        !title || title.endsWith(appName)
            ? title || appName
            : `${title} - ${appName}`,
    serverHead: true,
    layout: (name) => {
        switch (true) {
            case name.startsWith('public/'):
                return PublicLayout;
            case name.startsWith('auth/'):
                return AuthLayout;
            case name.startsWith('settings/'):
                return [AppLayout, SettingsLayout];
            default:
                return AppLayout;
        }
    },
    strictMode: true,
    withApp(app) {
        return (
            <TooltipProvider delayDuration={0}>
                {app}
                <Toaster />
            </TooltipProvider>
        );
    },
    progress: {
        color: '#4B5563',
    },
});

// This will set light / dark mode on load...
initializeTheme();

// Surface one-time flash toasts sent from the backend through Sonner.
router.on('flash', (event) => {
    const flash = event.detail?.flash as
        | { toast?: { type?: string; message?: string } }
        | undefined;
    const payload = flash?.toast;

    if (!payload?.message) {
        return;
    }

    const type = payload.type ?? 'success';

    if (type === 'error' || type === 'danger') {
        toast.error(payload.message);
    } else if (type === 'warning') {
        toast.warning(payload.message);
    } else {
        toast.success(payload.message);
    }
});

import ChatbotWidget from '@/components/chatbot-widget';
import { SiteFooter } from '@/components/portal/site-footer';
import { SiteHeader } from '@/components/portal/site-header';

export default function PublicLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="portal flex min-h-screen flex-col bg-white text-nila">
            <a
                href="#konten-utama"
                className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-xl focus:bg-nila focus:px-4 focus:py-2 focus:text-base focus:text-white"
            >
                Lompat ke konten
            </a>

            <SiteHeader />

            <main id="konten-utama" className="flex-1">
                {children}
            </main>

            <SiteFooter />
            <ChatbotWidget />
        </div>
    );
}

import { Link } from '@inertiajs/react';
import { ArrowRight, Search } from 'lucide-react';
import { PageHero } from '@/components/portal/page-hero';
import { MoreLink } from '@/components/portal/portal-blocks';
import { isGroup, navEntries } from '@/lib/portal-nav';
import { buttonAccent, buttonOutline, container } from '@/lib/portal-ui';
import { cn } from '@/lib/utils';
import { home } from '@/routes';
import { search } from '@/routes/public';

const messages: Record<number, { title: string; lead: string }> = {
    403: {
        title: 'Halaman ini tidak terbuka untuk akun Anda.',
        lead: 'Akun yang Anda pakai tidak memiliki izin. Hubungi pengelola portal bila Anda memang membutuhkannya.',
    },
    404: {
        title: 'Halaman tidak ditemukan.',
        lead: 'Tautan yang Anda buka mungkin sudah dipindahkan atau tidak pernah ada. Coba cari, atau pilih halaman di bawah.',
    },
};

const pages = navEntries.flatMap((entry) =>
    isGroup(entry) ? entry.items : entry.match === '/' ? [] : [entry],
);

export default function PublicError({ status }: { status: number }) {
    const { title, lead } = messages[status] ?? messages[404];

    return (
        <>
            <PageHero title={title} lead={lead}>
                <div className="flex flex-wrap gap-3">
                    <Link href={home()} className={buttonAccent}>
                        Kembali ke beranda
                        <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                    <Link href={search()} className={buttonOutline}>
                        <Search className="size-4" aria-hidden="true" />
                        Cari di portal
                    </Link>
                </div>
            </PageHero>

            <nav
                aria-label="Halaman lain"
                className={cn(container, 'py-14 md:py-20')}
            >
                <ul className="flex flex-wrap gap-x-9 gap-y-4">
                    {pages.map((page) => (
                        <li key={page.match}>
                            <MoreLink href={page.href}>{page.label}</MoreLink>
                        </li>
                    ))}
                </ul>
            </nav>
        </>
    );
}

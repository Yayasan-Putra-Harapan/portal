import { Link, usePage } from '@inertiajs/react';
import { GraduationCap } from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSplitLayout({ children }: AuthLayoutProps) {
    const { name } = usePage().props;

    return (
        <div className="grid min-h-svh lg:grid-cols-2">
            <aside className="relative hidden overflow-hidden bg-ink lg:flex lg:flex-col lg:justify-between lg:p-12">
                <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_100%_0%,var(--color-forest)_0%,transparent_55%),radial-gradient(90%_70%_at_0%_100%,var(--color-forest-deep)_0%,transparent_60%)] opacity-70"
                />
                <div
                    aria-hidden
                    className="pointer-events-none absolute top-1/3 -right-24 size-[28rem] rounded-full border border-white/10"
                />
                <div
                    aria-hidden
                    className="pointer-events-none absolute top-1/3 -right-10 size-[18rem] rounded-full border border-white/10"
                />

                <Link
                    href={home()}
                    className="relative z-10 flex items-center gap-2.5 text-lg font-medium text-white"
                >
                    <span className="flex size-9 items-center justify-center rounded-lg bg-white/10">
                        <AppLogoIcon className="size-5 fill-current text-white" />
                    </span>
                    {name}
                </Link>

                <div className="relative z-10 max-w-md space-y-6 text-white">
                    <h2 className="text-3xl leading-tight font-semibold tracking-tight text-balance">
                        Panel administrasi Yayasan Putra Harapan
                    </h2>
                    <p className="text-base leading-relaxed text-white/70">
                        Kelola konten, agenda, dan pengumuman portal sekolah
                        dari satu tempat yang aman.
                    </p>
                    <ul className="space-y-3 text-sm text-white/80">
                        {[
                            'Akses tunggal lewat Single Sign-On yayasan',
                            'Khusus administrator yang berwenang',
                            'Satu identitas untuk seluruh layanan',
                        ].map((item) => (
                            <li key={item} className="flex items-center gap-3">
                                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-white/10">
                                    <GraduationCap className="size-3.5 text-brass" />
                                </span>
                                {item}
                            </li>
                        ))}
                    </ul>
                </div>

                <p className="relative z-10 text-xs text-white/40">
                    &copy; {new Date().getFullYear()} Yayasan Putra Harapan
                </p>
            </aside>

            <main className="flex items-center justify-center bg-bone px-6 py-12 sm:px-10">
                <div className="w-full max-w-sm">
                    <div className="flex flex-col gap-8 rounded-2xl border border-line bg-paper p-8 shadow-sm sm:p-10">
                        <Link
                            href={home()}
                            className="mx-auto mb-1 flex items-center gap-2 text-sm font-medium text-ink lg:hidden"
                        >
                            <span className="flex size-8 items-center justify-center rounded-lg bg-forest/10">
                                <AppLogoIcon className="size-4 fill-current text-forest" />
                            </span>
                            {name}
                        </Link>
                        {children}
                    </div>
                </div>
            </main>
        </div>
    );
}

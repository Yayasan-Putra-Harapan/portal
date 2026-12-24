import { Link } from '@inertiajs/react';
import { PhotoTileWall } from '@/components/portal/tile-wall';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSplitLayout({ children }: AuthLayoutProps) {
    return (
        <div className="grid min-h-svh bg-white text-nila lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
            <main className="flex flex-col px-6 py-6 sm:px-10">
                <Link
                    href={home()}
                    className="flex items-center gap-3 self-start"
                >
                    <img
                        src="/img/logo-yayasan.jpg"
                        alt=""
                        className="khatam size-11 object-cover"
                    />
                    <span className="font-kufi text-lg font-bold">
                        Putra Harapan
                    </span>
                </Link>
                <div className="my-auto w-full max-w-sm self-center py-12">
                    {children}
                </div>
            </main>

            <aside
                aria-hidden="true"
                className="relative hidden overflow-hidden bg-laut lg:block"
            >
                <div className="absolute inset-0">
                    <PhotoTileWall
                        src="/images/portal/sd-1.jpg"
                        alt=""
                        colors={{
                            'star-0-0': 'fill-kunyit',
                            'star-1-2': 'fill-langit',
                            'star-3-0': 'fill-delima',
                            'cross-1-1': 'fill-nila',
                            'cross-3-2': 'fill-kunyit-tua',
                        }}
                    />
                </div>
            </aside>
        </div>
    );
}

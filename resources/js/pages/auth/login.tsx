import { Head } from '@inertiajs/react';
import { ArrowRight, ShieldCheck } from 'lucide-react';

type Props = {
    status?: string;
    errors?: Record<string, string>;
};

export default function Login({ status, errors }: Props) {
    return (
        <>
            <Head title="Masuk Admin" />

            <div className="flex flex-col gap-6">
                <div className="grid gap-2 text-center">
                    <div className="mx-auto mb-1 flex size-12 items-center justify-center rounded-xl bg-forest/10 text-forest ring-1 ring-forest/15">
                        <ShieldCheck className="size-6" />
                    </div>
                    <h1 className="text-2xl font-semibold tracking-tight text-ink">
                        Masuk ke Panel Admin
                    </h1>
                    <p className="text-sm text-pretty text-muted-foreground">
                        Gunakan akun Yayasan Anda melalui Single Sign-On. Hanya
                        administrator yang dapat mengakses panel ini.
                    </p>
                </div>

                {status && (
                    <div className="rounded-lg border border-forest/15 bg-forest/5 px-4 py-3 text-center text-sm font-medium text-forest">
                        {status}
                    </div>
                )}

                {errors?.sso && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/40 dark:text-red-300">
                        {errors.sso}
                    </div>
                )}

                <SsoButton />

                <p className="text-center text-xs leading-relaxed text-muted-foreground">
                    Akun dikelola di Master Data. Hubungi administrator yayasan
                    jika Anda tidak memiliki akses.
                </p>
            </div>
        </>
    );
}

function SsoButton() {
    return (
        <a href="/auth/sso/redirect" className="block">
            <button
                type="button"
                data-test="sso-login-button"
                className="group flex w-full items-center justify-center gap-2 rounded-lg bg-forest px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-forest-deep focus-visible:ring-2 focus-visible:ring-forest/40 focus-visible:outline-none"
            >
                <ShieldCheck className="size-4" />
                Masuk dengan SSO
                <ArrowRight className="ml-auto size-4 opacity-70 transition-transform group-hover:translate-x-0.5" />
            </button>
        </a>
    );
}

Login.layout = {
    title: 'Masuk ke Panel Admin',
    description: 'Autentikasi administrator melalui Single Sign-On yayasan',
};

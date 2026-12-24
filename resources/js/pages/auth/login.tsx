import { Head } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { redirect as ssoRedirect } from '@/routes/sso';

type Props = {
    status?: string;
    errors?: Record<string, string>;
};

export default function Login({ status, errors }: Props) {
    return (
        <>
            <Head title="Masuk Admin" />

            <h1 className="font-kufi text-3xl leading-tight font-bold tracking-tight">
                Masuk ke panel admin
            </h1>
            <p className="mt-3 text-base leading-relaxed">
                Gunakan akun yayasan Anda. Panel ini khusus administrator.
            </p>

            {status && (
                <p
                    role="status"
                    className="mt-5 rounded-lg bg-awan px-4 py-3 text-sm font-medium"
                >
                    {status}
                </p>
            )}

            {errors?.sso && (
                <p
                    role="alert"
                    className="mt-5 rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
                >
                    {errors.sso}
                </p>
            )}

            <a
                href={ssoRedirect.url()}
                data-test="sso-login-button"
                className="mt-7 flex items-center justify-between rounded-xl bg-laut px-5 py-3.5 text-base font-semibold text-white transition-colors outline-none hover:bg-nila focus-visible:ring-4 focus-visible:ring-langit"
            >
                Masuk dengan SSO
                <ArrowRight className="size-5" aria-hidden="true" />
            </a>

            <p className="mt-5 text-sm leading-relaxed text-nila/80">
                Belum punya akses? Hubungi administrator yayasan.
            </p>
        </>
    );
}

Login.layout = {
    title: 'Masuk ke Panel Admin',
    description: 'Autentikasi administrator melalui Single Sign-On yayasan',
};

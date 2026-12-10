import { Head, usePage } from '@inertiajs/react';
import Heading from '@/components/heading';
import { edit } from '@/routes/profile';
import type { Auth } from '@/types';

type PageProps = {
    auth: Auth;
};

export default function Profile() {
    const { auth } = usePage<PageProps>().props;

    // Identity is owned by the yayasan SSO, which overwrites these values on
    // every login. The page is therefore read-only: changing a name or email
    // here would silently revert the next time the user signs in.
    const rows = [
        { label: 'Nama', value: auth.user.name },
        { label: 'Email', value: auth.user.email },
        { label: 'Username', value: auth.user.username ?? '—' },
    ];

    return (
        <>
            <Head title="Profil" />

            <h1 className="sr-only">Profil</h1>

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="Profil"
                    description="Data akun Anda disinkronkan dari Single Sign-On yayasan"
                />

                <dl className="space-y-4">
                    {rows.map((row) => (
                        <div
                            key={row.label}
                            className="grid gap-1 border-b pb-4 last:border-0"
                        >
                            <dt className="text-sm text-muted-foreground">
                                {row.label}
                            </dt>
                            <dd className="text-sm font-medium break-all">
                                {row.value}
                            </dd>
                        </div>
                    ))}
                </dl>

                <p className="text-sm text-muted-foreground">
                    Ingin mengubah nama atau email? Hubungi administrator
                    yayasan. Perubahan di sini akan tertimpa data Master Data
                    saat Anda masuk berikutnya.
                </p>
            </div>
        </>
    );
}

Profile.layout = {
    breadcrumbs: [
        {
            title: 'Profil',
            href: edit(),
        },
    ],
};

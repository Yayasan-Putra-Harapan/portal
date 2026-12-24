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

            <div className="space-y-3">
                <Heading
                    variant="small"
                    title="Profil"
                    description="Data akun dari Single Sign-On yayasan."
                />

                <dl className="divide-y divide-border rounded-lg border border-border">
                    {rows.map((row) => (
                        <div
                            key={row.label}
                            className="grid grid-cols-[6rem_1fr] gap-2 px-4 py-2.5"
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
                    Untuk mengubah nama atau email, hubungi administrator
                    yayasan.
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

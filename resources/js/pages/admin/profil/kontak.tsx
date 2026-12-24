import { Head, Link, useForm } from '@inertiajs/react';
import { ExternalLink } from 'lucide-react';
import type { FormEvent } from 'react';
import {
    AdminPage,
    PageHeader,
    SaveBar,
    TextField,
} from '@/components/admin/kit';
import {
    FormSection,
    formatUpdatedAt,
} from '@/components/admin/profile-form-kit';
import { Button } from '@/components/ui/button';
import { edit as jenjangEdit } from '@/routes/admin/profil/jenjang';
import {
    edit as kontakEdit,
    update as kontakUpdate,
} from '@/routes/admin/profil/kontak';
import { contact as publicContact } from '@/routes/public';

type ContactContent = {
    office: string;
    phone: string;
    ppdb_phone: string;
    email: string;
    hours: string;
    region: string;
    map_query: string;
    map_note: string | null;
    ppdb_url: string;
};

type UnitContact = {
    slug: string;
    level: string;
    name: string;
    address: string | null;
    phone: string | null;
    email: string | null;
};

export default function Kontak({
    contact,
    unitContacts,
    updated_at,
}: {
    contact: ContactContent;
    unitContacts: UnitContact[];
    updated_at: string | null;
}) {
    const { data, setData, put, processing, errors, isDirty } =
        useForm<ContactContent>(contact);

    const updatedLabel = formatUpdatedAt(updated_at);

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        put(kontakUpdate.url(), { preserveScroll: true });
    };

    const text = (
        field: keyof ContactContent,
        label: string,
        maxLength: number,
    ) => ({
        id: `contact-${field.replace('_', '-')}`,
        label,
        maxLength,
        value: data[field] ?? '',
        onChange: (value: string) => setData(field, value),
        error: errors[field],
    });

    return (
        <>
            <Head title="Kontak" />

            <AdminPage>
                <PageHeader title="Kontak">
                    <Button asChild variant="outline" size="sm">
                        <a
                            href={publicContact().url}
                            target="_blank"
                            rel="noreferrer"
                        >
                            Lihat halaman
                            <ExternalLink />
                        </a>
                    </Button>
                </PageHeader>

                <form onSubmit={submit} className="flex flex-1 flex-col gap-4">
                    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
                        <div className="grid gap-4">
                            <FormSection
                                title="Kantor yayasan"
                                description="Tampil di header, footer, halaman kontak, dan halaman masukan."
                            >
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <TextField
                                        {...text(
                                            'office',
                                            'Alamat kantor',
                                            255,
                                        )}
                                        className="sm:col-span-2"
                                    />
                                    <TextField
                                        {...text(
                                            'phone',
                                            'Telepon kantor',
                                            100,
                                        )}
                                        placeholder="(0281) 433 237"
                                    />
                                    <TextField
                                        {...text(
                                            'ppdb_phone',
                                            'Telepon panitia PPDB',
                                            100,
                                        )}
                                        placeholder="0877-1870-7000"
                                    />
                                    <TextField
                                        {...text('email', 'Email', 150)}
                                        type="email"
                                        placeholder="info@putraharapan.sch.id"
                                    />
                                    <TextField
                                        {...text('hours', 'Jam layanan', 150)}
                                        placeholder="Senin–Jumat, 07.00–15.00 WIB"
                                    />
                                    <TextField
                                        {...text('region', 'Wilayah', 150)}
                                        placeholder="Purwokerto Barat, Banyumas, Jawa Tengah"
                                        className="sm:col-span-2"
                                    />
                                </div>
                            </FormSection>

                            <FormSection title="Peta dan PPDB">
                                <TextField
                                    {...text(
                                        'map_query',
                                        'Pencarian Google Maps',
                                        255,
                                    )}
                                    placeholder="Jl. Ks. Tubun No.77, Purwokerto Barat"
                                    hint="Alamat atau nama tempat yang dicari di Google Maps."
                                />
                                <TextField
                                    {...text(
                                        'map_note',
                                        'Keterangan peta',
                                        255,
                                    )}
                                    optional
                                    placeholder="Peta mengarah ke kantor yayasan di Jl. Ks. Tubun, Purwokerto Barat."
                                />
                                <TextField
                                    {...text('ppdb_url', 'Tautan PPDB', 255)}
                                    type="url"
                                    placeholder="https://ppdb.putraharapan.my.id/"
                                    hint="Dipakai semua tombol Daftar PPDB."
                                />
                            </FormSection>
                        </div>

                        <FormSection
                            title="Kontak jenjang"
                            description="Diatur di halaman Jenjang Pendidikan."
                        >
                            <ul className="-my-2 divide-y divide-border">
                                {unitContacts.map((unit) => (
                                    <li key={unit.slug}>
                                        <Link
                                            href={jenjangEdit.url({
                                                query: { tab: unit.slug },
                                            })}
                                            className="grid grid-cols-[3rem_1fr] gap-2 py-2 text-[13px] hover:text-primary"
                                        >
                                            <span className="font-semibold">
                                                {unit.level}
                                            </span>
                                            <span className="min-w-0 text-muted-foreground">
                                                <span className="block truncate">
                                                    {unit.phone ||
                                                        'Telepon belum diisi'}
                                                </span>
                                                {unit.email && (
                                                    <span className="block truncate">
                                                        {unit.email}
                                                    </span>
                                                )}
                                            </span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </FormSection>
                    </div>

                    <SaveBar
                        isDirty={isDirty}
                        processing={processing}
                        savedNote={
                            updatedLabel &&
                            `Terakhir diperbarui ${updatedLabel}`
                        }
                    />
                </form>
            </AdminPage>
        </>
    );
}

Kontak.layout = {
    breadcrumbs: [{ title: 'Kontak', href: kontakEdit() }],
};

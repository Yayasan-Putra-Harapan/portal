import { Head, Link, useForm } from '@inertiajs/react';
import { Check, ExternalLink, Loader2, Save } from 'lucide-react';
import type { FormEvent } from 'react';
import {
    formatUpdatedAt,
    textareaClass,
} from '@/components/admin/profile-form-kit';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import {
    edit as kontakEdit,
    update as kontakUpdate,
} from '@/routes/admin/profil/kontak';
import { edit as jenjangEdit } from '@/routes/admin/profil/jenjang';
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

    return (
        <>
            <Head title="Kontak" />

            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1.5">
                        <p className="text-sm font-medium text-subtle">
                            Profil Yayasan
                        </p>
                        <h1 className="font-display text-3xl tracking-tight text-heading">
                            Kontak
                        </h1>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-subtle">
                            <p className="max-w-2xl">
                                Kelola kontak kantor yayasan, jam layanan, peta,
                                dan tautan PPDB yang tampil di portal.
                            </p>
                            {updatedLabel && (
                                <span className="text-xs">
                                    Diperbarui {updatedLabel}
                                </span>
                            )}
                            {isDirty && (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-400">
                                    <span
                                        aria-hidden="true"
                                        className="size-1.5 rounded-full bg-current"
                                    />
                                    Belum disimpan
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button asChild variant="outline">
                            <a
                                href={publicContact().url}
                                target="_blank"
                                rel="noreferrer"
                            >
                                <ExternalLink />
                                Lihat halaman
                            </a>
                        </Button>
                        <Button
                            type="submit"
                            form="kontak-form"
                            disabled={processing}
                        >
                            {processing ? (
                                <Loader2 className="animate-spin" />
                            ) : (
                                <Save />
                            )}
                            {processing ? 'Menyimpan…' : 'Simpan perubahan'}
                        </Button>
                    </div>
                </div>

                <form
                    id="kontak-form"
                    onSubmit={submit}
                    className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]"
                >
                    <div className="min-w-0 space-y-6">
                        <section className="space-y-5 rounded-xl border border-hairline bg-surface p-5 md:p-6">
                            <div>
                                <h2 className="text-sm font-semibold text-heading">
                                    Kantor yayasan
                                </h2>
                                <p className="mt-0.5 text-xs text-subtle">
                                    Tampil di halaman kontak, footer, header,
                                    dan halaman masukan.
                                </p>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="grid gap-2 sm:col-span-2">
                                    <Label htmlFor="contact-office">
                                        Alamat kantor
                                    </Label>
                                    <textarea
                                        id="contact-office"
                                        value={data.office}
                                        onChange={(event) =>
                                            setData(
                                                'office',
                                                event.target.value,
                                            )
                                        }
                                        rows={2}
                                        maxLength={255}
                                        aria-invalid={Boolean(errors.office)}
                                        className={cn(
                                            textareaClass,
                                            errors.office &&
                                                'border-destructive',
                                        )}
                                    />
                                    <InputError message={errors.office} />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="contact-phone">
                                        Telepon kantor
                                    </Label>
                                    <Input
                                        id="contact-phone"
                                        value={data.phone}
                                        onChange={(event) =>
                                            setData('phone', event.target.value)
                                        }
                                        placeholder="(0281) 433 237"
                                        maxLength={100}
                                        aria-invalid={Boolean(errors.phone)}
                                    />
                                    <InputError message={errors.phone} />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="contact-ppdb-phone">
                                        Telepon panitia PPDB
                                    </Label>
                                    <Input
                                        id="contact-ppdb-phone"
                                        value={data.ppdb_phone}
                                        onChange={(event) =>
                                            setData(
                                                'ppdb_phone',
                                                event.target.value,
                                            )
                                        }
                                        placeholder="0877-1870-7000"
                                        maxLength={100}
                                        aria-invalid={Boolean(
                                            errors.ppdb_phone,
                                        )}
                                    />
                                    <InputError message={errors.ppdb_phone} />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="contact-email">Email</Label>
                                    <Input
                                        id="contact-email"
                                        type="email"
                                        value={data.email}
                                        onChange={(event) =>
                                            setData('email', event.target.value)
                                        }
                                        placeholder="info@putraharapan.sch.id"
                                        maxLength={150}
                                        aria-invalid={Boolean(errors.email)}
                                    />
                                    <InputError message={errors.email} />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="contact-hours">
                                        Jam layanan
                                    </Label>
                                    <Input
                                        id="contact-hours"
                                        value={data.hours}
                                        onChange={(event) =>
                                            setData('hours', event.target.value)
                                        }
                                        placeholder="Senin–Jumat, 07.00–15.00 WIB"
                                        maxLength={150}
                                        aria-invalid={Boolean(errors.hours)}
                                    />
                                    <InputError message={errors.hours} />
                                </div>

                                <div className="grid gap-2 sm:col-span-2">
                                    <Label htmlFor="contact-region">
                                        Wilayah
                                    </Label>
                                    <Input
                                        id="contact-region"
                                        value={data.region}
                                        onChange={(event) =>
                                            setData(
                                                'region',
                                                event.target.value,
                                            )
                                        }
                                        placeholder="Purwokerto Barat, Banyumas, Jawa Tengah"
                                        maxLength={150}
                                        aria-invalid={Boolean(errors.region)}
                                    />
                                    <InputError message={errors.region} />
                                </div>
                            </div>
                        </section>

                        <section className="space-y-5 rounded-xl border border-hairline bg-surface p-5 md:p-6">
                            <div>
                                <h2 className="text-sm font-semibold text-heading">
                                    Peta
                                </h2>
                                <p className="mt-0.5 text-xs text-subtle">
                                    Titik Google Maps yang ditampilkan di
                                    halaman kontak.
                                </p>
                            </div>

                            <div className="grid gap-4">
                                <div className="grid gap-2">
                                    <Label htmlFor="contact-map-query">
                                        Query Google Maps
                                    </Label>
                                    <Input
                                        id="contact-map-query"
                                        value={data.map_query}
                                        onChange={(event) =>
                                            setData(
                                                'map_query',
                                                event.target.value,
                                            )
                                        }
                                        placeholder="Jl. Ks. Tubun No.77, Purwokerto Barat"
                                        maxLength={255}
                                        aria-invalid={Boolean(errors.map_query)}
                                    />
                                    <p className="text-xs text-subtle">
                                        Alamat atau nama tempat yang dicari di
                                        Google Maps.
                                    </p>
                                    <InputError message={errors.map_query} />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="contact-map-note">
                                        Keterangan peta{' '}
                                        <span className="font-normal text-subtle">
                                            (opsional)
                                        </span>
                                    </Label>
                                    <Input
                                        id="contact-map-note"
                                        value={data.map_note ?? ''}
                                        onChange={(event) =>
                                            setData(
                                                'map_note',
                                                event.target.value,
                                            )
                                        }
                                        placeholder="Peta mengarah ke kantor yayasan di Jl. Ks. Tubun, Purwokerto Barat."
                                        maxLength={255}
                                        aria-invalid={Boolean(errors.map_note)}
                                    />
                                    <InputError message={errors.map_note} />
                                </div>
                            </div>
                        </section>

                        <section className="space-y-5 rounded-xl border border-hairline bg-surface p-5 md:p-6">
                            <div>
                                <h2 className="text-sm font-semibold text-heading">
                                    Tautan PPDB
                                </h2>
                                <p className="mt-0.5 text-xs text-subtle">
                                    Tombol daftar PPDB di header, beranda, dan
                                    halaman unit.
                                </p>
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="contact-ppdb-url">
                                    URL PPDB
                                </Label>
                                <Input
                                    id="contact-ppdb-url"
                                    type="url"
                                    value={data.ppdb_url}
                                    onChange={(event) =>
                                        setData('ppdb_url', event.target.value)
                                    }
                                    placeholder="https://ppdb.putraharapan.my.id/"
                                    maxLength={255}
                                    aria-invalid={Boolean(errors.ppdb_url)}
                                />
                                <InputError message={errors.ppdb_url} />
                            </div>
                        </section>
                    </div>

                    <aside className="lg:sticky lg:top-6 lg:self-start">
                        <div className="rounded-xl border border-hairline bg-surface p-5">
                            <h2 className="text-sm font-semibold text-heading">
                                Kontak unit pendidikan
                            </h2>
                            <p className="mt-1 text-xs text-subtle">
                                Kontak tiap jenjang diatur di halaman Jenjang
                                Pendidikan.
                            </p>

                            <ul className="mt-4 divide-y divide-hairline">
                                {unitContacts.map((unit) => (
                                    <li
                                        key={unit.slug}
                                        className="py-3 first:pt-0 last:pb-0"
                                    >
                                        <Link
                                            href={jenjangEdit.url({
                                                query: {
                                                    tab: unit.slug,
                                                },
                                            })}
                                            className="block rounded-lg transition-colors outline-none hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/40"
                                        >
                                            <span className="block text-sm font-medium text-heading">
                                                {unit.level}
                                            </span>
                                            <span className="block truncate text-xs text-subtle">
                                                {unit.name}
                                            </span>
                                            {(unit.phone || unit.email) && (
                                                <span className="mt-1 block truncate text-xs text-subtle">
                                                    {[unit.phone, unit.email]
                                                        .filter(Boolean)
                                                        .join(' · ')}
                                                </span>
                                            )}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </aside>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-4 lg:col-span-2">
                        <p className="inline-flex items-center gap-1.5 text-xs text-subtle">
                            {isDirty ? (
                                <>
                                    <span
                                        aria-hidden="true"
                                        className="size-1.5 rounded-full bg-amber-500"
                                    />
                                    Ada perubahan yang belum disimpan.
                                </>
                            ) : (
                                <>
                                    <Check className="size-3.5 text-emerald-500" />
                                    Semua perubahan sudah tersimpan.
                                </>
                            )}
                        </p>
                        <Button type="submit" disabled={processing}>
                            {processing ? (
                                <Loader2 className="animate-spin" />
                            ) : (
                                <Save />
                            )}
                            {processing ? 'Menyimpan…' : 'Simpan perubahan'}
                        </Button>
                    </div>
                </form>
            </div>
        </>
    );
}

Kontak.layout = {
    breadcrumbs: [{ title: 'Kontak', href: kontakEdit() }],
};

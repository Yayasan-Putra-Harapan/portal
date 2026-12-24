import { Head, useForm } from '@inertiajs/react';
import { ExternalLink } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import {
    AdminPage,
    PageHeader,
    SaveBar,
    TabStrip,
    TextField,
} from '@/components/admin/kit';
import {
    FormSection,
    formatUpdatedAt,
    PreviewFrame,
    TextListEditor,
} from '@/components/admin/profile-form-kit';
import type { ErrorMap } from '@/components/admin/profile-form-kit';
import { ThumbnailUploader } from '@/components/admin/thumbnail-uploader';
import { Button } from '@/components/ui/button';
import {
    edit as jenjangEdit,
    update as jenjangUpdate,
} from '@/routes/admin/profil/jenjang';
import { units as publicUnits } from '@/routes/public';

type AdminUnit = {
    id: number | null;
    slug: string;
    level: string;
    name: string;
    ages: string;
    tagline: string;
    description: string;
    programs: string[];
    address: string | null;
    phone: string | null;
    email: string | null;
    website: string | null;
    photo_url: string | null;
    photo_alt: string | null;
    caption: string | null;
    photo: File | null;
    remove_photo: boolean;
};

type FormData = { units: AdminUnit[] };

type Props = {
    units: AdminUnit[];
    tab: string;
    updated_at: string | null;
};

export default function JenjangPendidikan({ units, tab, updated_at }: Props) {
    const initialIndex = Math.max(
        units.findIndex((unit) => unit.slug === tab),
        0,
    );
    const [activeIndex, setActiveIndex] = useState(initialIndex);

    const { data, setData, post, processing, errors, isDirty, transform } =
        useForm<FormData>({ units });

    const errorMap = errors as unknown as ErrorMap;
    const updatedLabel = formatUpdatedAt(updated_at);
    const activeUnit = data.units[activeIndex] ?? data.units[0];

    const updateUnit = (index: number, patch: Partial<AdminUnit>) => {
        setData(
            'units',
            data.units.map((unit, i) =>
                i === index ? { ...unit, ...patch } : unit,
            ),
        );
    };

    const tabs = data.units.map((unit, index) => ({
        key: String(index),
        label: unit.level || unit.name,
        invalid: Object.keys(errorMap).some(
            (key) => key === 'units' || key.startsWith(`units.${index}.`),
        ),
    }));

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        transform((form) => {
            const out: Record<string, unknown> = { ...form };
            out._method = 'put';

            return out;
        });

        post(jenjangUpdate.url({ query: { tab: activeUnit?.slug } }), {
            preserveScroll: true,
            forceFormData: true,
            onSuccess: (page) => {
                const fresh = page.props.units as AdminUnit[] | undefined;

                if (fresh?.length) {
                    setData('units', fresh);
                }
            },
            onError: (serverErrors) => {
                const map = serverErrors as unknown as ErrorMap;
                const match = Object.keys(map)
                    .map((key) => key.match(/^units\.(\d+)\./))
                    .find((found) => found !== null);
                const index = match ? Number(match[1]) : 0;

                if (data.units[index]) {
                    setActiveIndex(index);
                }
            },
        });
    };

    if (!activeUnit) {
        return null;
    }

    /** Props shared by every plain text field of the active unit. */
    const text = (
        field:
            | 'name'
            | 'level'
            | 'ages'
            | 'tagline'
            | 'description'
            | 'address'
            | 'phone'
            | 'email'
            | 'website'
            | 'slug'
            | 'photo_alt'
            | 'caption',
        label: string,
        maxLength: number,
    ) => ({
        id: `unit-${field.replace('_', '-')}`,
        label,
        maxLength,
        value: activeUnit[field] ?? '',
        onChange: (value: string) =>
            updateUnit(activeIndex, { [field]: value }),
        error: errorMap[`units.${activeIndex}.${field}`],
    });

    return (
        <>
            <Head title="Jenjang Pendidikan" />

            <AdminPage>
                <PageHeader title="Jenjang Pendidikan">
                    <Button asChild variant="outline" size="sm">
                        <a
                            href={publicUnits().url}
                            target="_blank"
                            rel="noreferrer"
                        >
                            Lihat halaman
                            <ExternalLink />
                        </a>
                    </Button>
                </PageHeader>

                <TabStrip
                    label="Pilih jenjang pendidikan"
                    items={tabs}
                    active={String(activeIndex)}
                    onChange={(key) => setActiveIndex(Number(key))}
                />

                <form onSubmit={submit} className="flex flex-1 flex-col gap-4">
                    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
                        <div
                            id={`panel-${activeIndex}`}
                            role="tabpanel"
                            aria-labelledby={`tab-${activeIndex}`}
                            className="grid content-start gap-4"
                        >
                            <FormSection title="Identitas">
                                <div className="grid gap-4 sm:grid-cols-4">
                                    <TextField
                                        {...text('name', 'Nama jenjang', 150)}
                                        placeholder="PAUD Terpadu Putra Harapan"
                                        className="sm:col-span-2"
                                    />
                                    <TextField
                                        {...text('level', 'Label', 50)}
                                        placeholder="PAUD"
                                    />
                                    <TextField
                                        {...text('ages', 'Rentang usia', 100)}
                                        placeholder="3–6 tahun"
                                    />
                                    <TextField
                                        {...text('tagline', 'Tagline', 200)}
                                        placeholder="Bermain dengan arah, bertumbuh dengan adab."
                                        className="sm:col-span-4"
                                    />
                                    <TextField
                                        {...text(
                                            'description',
                                            'Deskripsi',
                                            2000,
                                        )}
                                        rows={3}
                                        showCount
                                        placeholder="Ceritakan cara jenjang ini mendampingi siswa…"
                                        className="sm:col-span-4"
                                    />
                                </div>
                            </FormSection>

                            <FormSection title="Program khas">
                                <TextListEditor
                                    items={activeUnit.programs}
                                    onChange={(items) =>
                                        updateUnit(activeIndex, {
                                            programs: items,
                                        })
                                    }
                                    itemLabel="Program khas"
                                    placeholder="Sentra bermain dan motorik"
                                    addLabel="Tambah program khas"
                                    idPrefix={`unit-program-${activeIndex}`}
                                    errorMap={errorMap}
                                    errorPrefix={`units.${activeIndex}.programs`}
                                    listError={
                                        errorMap[
                                            `units.${activeIndex}.programs`
                                        ]
                                    }
                                />
                            </FormSection>

                            <FormSection
                                title="Kontak"
                                description="Tampil di halaman jenjang dan halaman kontak."
                            >
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <TextField
                                        {...text('address', 'Alamat', 255)}
                                        placeholder="Jl. Pasiraja No. 22, Bantarsoka, Purwokerto Barat"
                                        className="sm:col-span-2"
                                    />
                                    <TextField
                                        {...text('phone', 'Telepon', 100)}
                                        placeholder="(0281) 433 237"
                                    />
                                    <TextField
                                        {...text('email', 'Email', 150)}
                                        type="email"
                                        placeholder="unit@putra-harapan.sch.id"
                                    />
                                    <TextField
                                        {...text('website', 'Situs web', 255)}
                                        type="url"
                                        placeholder="https://paud.putra-harapan.sch.id"
                                    />
                                    <TextField
                                        {...text('slug', 'Slug', 100)}
                                        placeholder="paud"
                                        hint={`Penanda #${activeUnit.slug} di tautan halaman.`}
                                    />
                                </div>
                            </FormSection>

                            <FormSection title="Foto">
                                <ThumbnailUploader
                                    key={activeIndex}
                                    name={`units.${activeIndex}.photo`}
                                    label="Unggah foto jenjang"
                                    initialUrl={activeUnit.photo_url}
                                    error={
                                        errorMap[`units.${activeIndex}.photo`]
                                    }
                                    onChange={(file) =>
                                        updateUnit(activeIndex, {
                                            photo: file,
                                            remove_photo: file === null,
                                        })
                                    }
                                />
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <TextField
                                        {...text(
                                            'photo_alt',
                                            'Teks alternatif',
                                            255,
                                        )}
                                        placeholder="Deskripsi singkat foto"
                                    />
                                    <TextField
                                        {...text(
                                            'caption',
                                            'Keterangan foto',
                                            255,
                                        )}
                                        placeholder="Kegiatan luar kelas di lingkungan Putra Harapan."
                                    />
                                </div>
                            </FormSection>
                        </div>

                        <Preview unit={activeUnit} />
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

JenjangPendidikan.layout = {
    breadcrumbs: [{ title: 'Jenjang Pendidikan', href: jenjangEdit() }],
};

function Preview({ unit }: { unit: AdminUnit }) {
    const programs = unit.programs.filter((program) => program.trim() !== '');
    const contacts = [
        unit.address,
        unit.phone,
        unit.email,
        unit.website,
    ].filter(Boolean);

    return (
        <PreviewFrame path={`${publicUnits().url}#${unit.slug}`}>
            {unit.photo_url && (
                <img
                    src={unit.photo_url}
                    alt={unit.photo_alt ?? ''}
                    className="aspect-[4/3] w-full object-cover"
                />
            )}
            <div className="space-y-3 p-5">
                <div>
                    <p className="font-semibold text-laut">
                        {[unit.level, unit.ages]
                            .filter((part) => part.trim() !== '')
                            .join(', ')}
                    </p>
                    <h3 className="font-kufi text-xl leading-tight font-bold">
                        {unit.name || 'Nama jenjang'}
                    </h3>
                </div>
                <p className="font-semibold">{unit.tagline}</p>
                <p>{unit.description}</p>
                {programs.length > 0 && (
                    <ul className="list-disc space-y-1 pl-5 marker:text-kunyit-tua">
                        {programs.map((program, index) => (
                            <li key={index}>{program}</li>
                        ))}
                    </ul>
                )}
                {contacts.length > 0 && (
                    <div className="border-t-2 border-nila pt-3">
                        {contacts.map((contact, index) => (
                            <p key={index} className="break-words">
                                {contact}
                            </p>
                        ))}
                    </div>
                )}
            </div>
        </PreviewFrame>
    );
}

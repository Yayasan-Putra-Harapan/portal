import { Head, useForm } from '@inertiajs/react';
import {
    AlertCircle,
    Check,
    ExternalLink,
    Eye,
    Loader2,
    Save,
    School,
} from 'lucide-react';
import type { FormEvent, KeyboardEvent } from 'react';
import { useRef, useState } from 'react';
import {
    formatUpdatedAt,
    PanelHeader,
    TextListEditor,
    textareaClass,
} from '@/components/admin/profile-form-kit';
import type { ErrorMap } from '@/components/admin/profile-form-kit';
import { ThumbnailUploader } from '@/components/admin/thumbnail-uploader';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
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
    const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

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
        key: `${unit.slug}-${index}`,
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

    const handleTabKeyDown = (
        event: KeyboardEvent<HTMLButtonElement>,
        index: number,
    ) => {
        let next = index;

        if (event.key === 'ArrowRight') {
            next = (index + 1) % tabs.length;
        } else if (event.key === 'ArrowLeft') {
            next = (index - 1 + tabs.length) % tabs.length;
        } else if (event.key === 'Home') {
            next = 0;
        } else if (event.key === 'End') {
            next = tabs.length - 1;
        } else {
            return;
        }

        event.preventDefault();
        setActiveIndex(next);
        tabRefs.current[next]?.focus();
    };

    if (!activeUnit) {
        return null;
    }

    const error = (field: string): string | undefined =>
        errorMap[`units.${activeIndex}.${field}`];

    const invalid = (field: string): boolean => Boolean(error(field));

    return (
        <>
            <Head title="Jenjang Pendidikan" />

            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1.5">
                        <p className="text-sm font-medium text-subtle">
                            Profil Yayasan
                        </p>
                        <h1 className="font-display text-3xl tracking-tight text-heading">
                            Jenjang Pendidikan
                        </h1>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-subtle">
                            <p className="max-w-2xl">
                                Kelola profil setiap jenjang: identitas, program
                                khas, kontak, dan foto.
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
                                href={publicUnits().url}
                                target="_blank"
                                rel="noreferrer"
                            >
                                <ExternalLink />
                                Lihat halaman
                            </a>
                        </Button>
                        <Button
                            type="submit"
                            form="jenjang-form"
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

                <div className="rounded-xl border border-hairline bg-surface p-1.5">
                    <div
                        role="tablist"
                        aria-label="Pilih jenjang pendidikan"
                        className="flex gap-1 overflow-x-auto"
                    >
                        {tabs.map((item, index) => {
                            const active = index === activeIndex;

                            return (
                                <button
                                    key={item.key}
                                    ref={(node) => {
                                        tabRefs.current[index] = node;
                                    }}
                                    type="button"
                                    role="tab"
                                    id={`tab-${data.units[index].slug}`}
                                    aria-selected={active}
                                    aria-controls={`panel-${data.units[index].slug}`}
                                    tabIndex={active ? 0 : -1}
                                    onClick={() => setActiveIndex(index)}
                                    onKeyDown={(event) =>
                                        handleTabKeyDown(event, index)
                                    }
                                    className={cn(
                                        'inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
                                        active
                                            ? 'bg-primary text-primary-foreground shadow-sm'
                                            : 'text-subtle hover:bg-surface-muted hover:text-heading',
                                    )}
                                >
                                    <School className="size-4" />
                                    {item.label}
                                    {item.invalid && (
                                        <AlertCircle
                                            className="size-3.5 text-destructive"
                                            aria-label="Ada isian yang perlu diperbaiki"
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>

                <form
                    id="jenjang-form"
                    onSubmit={submit}
                    className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]"
                >
                    <div className="min-w-0">
                        <div
                            id={`panel-${activeUnit.slug}`}
                            role="tabpanel"
                            aria-labelledby={`tab-${activeUnit.slug}`}
                            className="space-y-6 rounded-xl border border-hairline bg-surface p-5 md:p-6"
                        >
                            <PanelHeader
                                icon={School}
                                title={`Profil ${activeUnit.level || activeUnit.name}`}
                                description="Identitas, program khas, kontak, dan foto jenjang."
                            />

                            <section className="space-y-4">
                                <div>
                                    <h3 className="text-sm font-semibold text-heading">
                                        Identitas
                                    </h3>
                                    <p className="mt-0.5 text-xs text-subtle">
                                        Nama, rentang usia, dan deskripsi
                                        singkat jenjang.
                                    </p>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="grid gap-2">
                                        <Label htmlFor="unit-name">
                                            Nama jenjang
                                        </Label>
                                        <Input
                                            id="unit-name"
                                            value={activeUnit.name}
                                            onChange={(event) =>
                                                updateUnit(activeIndex, {
                                                    name: event.target.value,
                                                })
                                            }
                                            placeholder="PAUD Terpadu Putra Harapan"
                                            maxLength={150}
                                            aria-invalid={invalid('name')}
                                        />
                                        <InputError message={error('name')} />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="unit-level">
                                            Label jenjang
                                        </Label>
                                        <Input
                                            id="unit-level"
                                            value={activeUnit.level}
                                            onChange={(event) =>
                                                updateUnit(activeIndex, {
                                                    level: event.target.value,
                                                })
                                            }
                                            placeholder="PAUD"
                                            maxLength={50}
                                            aria-invalid={invalid('level')}
                                        />
                                        <InputError message={error('level')} />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="unit-ages">
                                            Rentang usia
                                        </Label>
                                        <Input
                                            id="unit-ages"
                                            value={activeUnit.ages}
                                            onChange={(event) =>
                                                updateUnit(activeIndex, {
                                                    ages: event.target.value,
                                                })
                                            }
                                            placeholder="3–6 tahun"
                                            maxLength={100}
                                            aria-invalid={invalid('ages')}
                                        />
                                        <InputError message={error('ages')} />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="unit-tagline">
                                            Tagline
                                        </Label>
                                        <Input
                                            id="unit-tagline"
                                            value={activeUnit.tagline}
                                            onChange={(event) =>
                                                updateUnit(activeIndex, {
                                                    tagline: event.target.value,
                                                })
                                            }
                                            placeholder="Bermain dengan arah, bertumbuh dengan adab."
                                            maxLength={200}
                                            aria-invalid={invalid('tagline')}
                                        />
                                        <InputError
                                            message={error('tagline')}
                                        />
                                    </div>

                                    <div className="grid gap-2 sm:col-span-2">
                                        <Label htmlFor="unit-description">
                                            Deskripsi
                                        </Label>
                                        <textarea
                                            id="unit-description"
                                            value={activeUnit.description}
                                            onChange={(event) =>
                                                updateUnit(activeIndex, {
                                                    description:
                                                        event.target.value,
                                                })
                                            }
                                            rows={4}
                                            maxLength={2000}
                                            placeholder="Ceritakan cara jenjang ini mendampingi siswa…"
                                            aria-invalid={invalid(
                                                'description',
                                            )}
                                            className={cn(
                                                textareaClass,
                                                invalid('description') &&
                                                    'border-destructive',
                                            )}
                                        />
                                        <div className="flex justify-between text-xs text-subtle">
                                            <span>
                                                Tampil di kartu jenjang dan
                                                halaman unit.
                                            </span>
                                            <span>
                                                {activeUnit.description.length}
                                                /2000
                                            </span>
                                        </div>
                                        <InputError
                                            message={error('description')}
                                        />
                                    </div>
                                </div>
                            </section>

                            <section className="space-y-3 border-t border-hairline pt-6">
                                <div>
                                    <Label>Program khas</Label>
                                    <p className="mt-1 text-xs text-subtle">
                                        Ditampilkan sebagai daftar butir di
                                        halaman jenjang dan beranda.
                                    </p>
                                </div>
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
                                    bullet
                                    idPrefix={`unit-program-${activeIndex}`}
                                    errorMap={errorMap}
                                    errorPrefix={`units.${activeIndex}.programs`}
                                    listError={
                                        errorMap[
                                            `units.${activeIndex}.programs`
                                        ]
                                    }
                                />
                            </section>

                            <section className="space-y-4 border-t border-hairline pt-6">
                                <div>
                                    <h3 className="text-sm font-semibold text-heading">
                                        Kontak &amp; tautan
                                    </h3>
                                    <p className="mt-0.5 text-xs text-subtle">
                                        Tampil di halaman jenjang dan halaman
                                        kontak.
                                    </p>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="grid gap-2 sm:col-span-2">
                                        <Label htmlFor="unit-address">
                                            Alamat
                                        </Label>
                                        <Input
                                            id="unit-address"
                                            value={activeUnit.address ?? ''}
                                            onChange={(event) =>
                                                updateUnit(activeIndex, {
                                                    address: event.target.value,
                                                })
                                            }
                                            placeholder="Jl. Pasiraja No. 22, Bantarsoka, Purwokerto Barat"
                                            maxLength={255}
                                            aria-invalid={invalid('address')}
                                        />
                                        <InputError
                                            message={error('address')}
                                        />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="unit-phone">
                                            Telepon
                                        </Label>
                                        <Input
                                            id="unit-phone"
                                            value={activeUnit.phone ?? ''}
                                            onChange={(event) =>
                                                updateUnit(activeIndex, {
                                                    phone: event.target.value,
                                                })
                                            }
                                            placeholder="(0281) 433 237"
                                            maxLength={100}
                                            aria-invalid={invalid('phone')}
                                        />
                                        <InputError message={error('phone')} />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="unit-email">
                                            Email
                                        </Label>
                                        <Input
                                            id="unit-email"
                                            type="email"
                                            value={activeUnit.email ?? ''}
                                            onChange={(event) =>
                                                updateUnit(activeIndex, {
                                                    email: event.target.value,
                                                })
                                            }
                                            placeholder="unit@putra-harapan.sch.id"
                                            maxLength={150}
                                            aria-invalid={invalid('email')}
                                        />
                                        <InputError message={error('email')} />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="unit-website">
                                            Situs web
                                        </Label>
                                        <Input
                                            id="unit-website"
                                            type="url"
                                            value={activeUnit.website ?? ''}
                                            onChange={(event) =>
                                                updateUnit(activeIndex, {
                                                    website: event.target.value,
                                                })
                                            }
                                            placeholder="https://paud.putra-harapan.sch.id"
                                            maxLength={255}
                                            aria-invalid={invalid('website')}
                                        />
                                        <InputError
                                            message={error('website')}
                                        />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="unit-slug">Slug</Label>
                                        <Input
                                            id="unit-slug"
                                            value={activeUnit.slug}
                                            onChange={(event) =>
                                                updateUnit(activeIndex, {
                                                    slug: event.target.value,
                                                })
                                            }
                                            placeholder="paud"
                                            maxLength={100}
                                            aria-invalid={invalid('slug')}
                                        />
                                        <p className="text-xs text-subtle">
                                            Penanda bagian (#{activeUnit.slug})
                                            pada tautan halaman.
                                        </p>
                                        <InputError message={error('slug')} />
                                    </div>
                                </div>
                            </section>

                            <section className="space-y-4 border-t border-hairline pt-6">
                                <div>
                                    <h3 className="text-sm font-semibold text-heading">
                                        Foto jenjang
                                    </h3>
                                    <p className="mt-0.5 text-xs text-subtle">
                                        Tampil di kartu beranda, pemilih
                                        jenjang, dan halaman unit. Rasio 4:3.
                                    </p>
                                </div>

                                <ThumbnailUploader
                                    key={activeIndex}
                                    name={`units.${activeIndex}.photo`}
                                    initialUrl={activeUnit.photo_url}
                                    error={error('photo')}
                                    onChange={(file) =>
                                        updateUnit(activeIndex, {
                                            photo: file,
                                            remove_photo: file === null,
                                        })
                                    }
                                />

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="grid gap-2">
                                        <Label htmlFor="unit-photo-alt">
                                            Teks alternatif
                                        </Label>
                                        <Input
                                            id="unit-photo-alt"
                                            value={activeUnit.photo_alt ?? ''}
                                            onChange={(event) =>
                                                updateUnit(activeIndex, {
                                                    photo_alt:
                                                        event.target.value,
                                                })
                                            }
                                            placeholder="Deskripsi singkat foto"
                                            maxLength={255}
                                            aria-invalid={invalid('photo_alt')}
                                        />
                                        <InputError
                                            message={error('photo_alt')}
                                        />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="unit-caption">
                                            Keterangan foto
                                        </Label>
                                        <Input
                                            id="unit-caption"
                                            value={activeUnit.caption ?? ''}
                                            onChange={(event) =>
                                                updateUnit(activeIndex, {
                                                    caption: event.target.value,
                                                })
                                            }
                                            placeholder="Kegiatan luar kelas di lingkungan Putra Harapan."
                                            maxLength={255}
                                            aria-invalid={invalid('caption')}
                                        />
                                        <InputError
                                            message={error('caption')}
                                        />
                                    </div>
                                </div>
                            </section>
                        </div>
                    </div>

                    <aside className="lg:sticky lg:top-6 lg:self-start">
                        <Preview unit={activeUnit} />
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

JenjangPendidikan.layout = {
    breadcrumbs: [{ title: 'Jenjang Pendidikan', href: jenjangEdit() }],
};

function Preview({ unit }: { unit: AdminUnit }) {
    const contactRows = [
        { label: 'Alamat', value: unit.address },
        { label: 'Telepon', value: unit.phone },
        { label: 'Email', value: unit.email },
        { label: 'Situs', value: unit.website },
    ].filter((row) => Boolean(row.value));

    return (
        <div className="overflow-hidden rounded-xl border border-hairline bg-surface">
            <div className="flex items-center justify-between gap-2 border-b border-hairline px-4 py-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-subtle">
                    <Eye className="size-3.5" />
                    Pratinjau portal
                </span>
                <span className="text-xs text-subtle">
                    /unit-pendidikan#{unit.slug}
                </span>
            </div>

            <div className="portal max-h-[calc(100vh-14rem)] overflow-y-auto">
                <div className="bg-bone p-6 text-ink">
                    {unit.photo_url ? (
                        <img
                            src={unit.photo_url}
                            alt={unit.photo_alt ?? ''}
                            className="aspect-[4/3] w-full rounded-2xl object-cover"
                        />
                    ) : (
                        <div className="flex aspect-[4/3] w-full items-center justify-center rounded-2xl bg-sand/60 text-xs text-ink/50">
                            Belum ada foto
                        </div>
                    )}

                    <h3 className="mt-4 font-display text-2xl leading-tight tracking-tight">
                        {unit.name || 'Nama jenjang'}
                    </h3>
                    <p className="mt-1 text-xs text-moss">
                        {[unit.ages, unit.tagline]
                            .filter((part) => part.trim() !== '')
                            .join(' · ')}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-ink/75">
                        {unit.description}
                    </p>

                    {unit.programs.filter((program) => program.trim() !== '')
                        .length > 0 && (
                        <>
                            <p className="mt-4 text-xs font-medium text-ink">
                                Program khas
                            </p>
                            <ul className="mt-2 grid gap-1.5 text-xs text-ink/75">
                                {unit.programs
                                    .filter((program) => program.trim() !== '')
                                    .map((program, index) => (
                                        <li key={index} className="flex gap-2">
                                            <span
                                                aria-hidden="true"
                                                className="ring-bullet mt-1.5"
                                            />
                                            {program}
                                        </li>
                                    ))}
                            </ul>
                        </>
                    )}

                    {contactRows.length > 0 && (
                        <dl className="mt-4 space-y-2 text-xs">
                            {contactRows.map((row) => (
                                <div key={row.label}>
                                    <dt className="text-ink/50">{row.label}</dt>
                                    <dd className="break-words text-ink/80">
                                        {row.value}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    )}
                </div>
            </div>
        </div>
    );
}

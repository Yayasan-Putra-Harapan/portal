import { useForm, usePage } from '@inertiajs/react';
import { useMemo } from 'react';
import {
    CheckField,
    Field,
    SaveBar,
    SelectField,
    TextField,
} from '@/components/admin/kit';
import { RichTextEditor } from '@/components/admin/rich-text-editor';
import { ThumbnailUploader } from '@/components/admin/thumbnail-uploader';
import { chipClass, panelClass } from '@/lib/admin-ui';
import { cn } from '@/lib/utils';

export type FieldDescriptor = {
    name: string;
    label: string;
    type:
        | 'text'
        | 'textarea'
        | 'datetime'
        | 'number'
        | 'select'
        | 'checkbox'
        | 'chips';
    placeholder?: string;
    options?: { value: string; label: string }[];
    hint?: string;
    min?: number;
    max?: number;
};

export type ContentFormValues = Record<string, unknown> & {
    body?: string;
    cover_url?: string | null;
};

type Props = {
    action: string;
    method: 'post' | 'put';
    hasCover: boolean;
    cancelHref: string;
    extras: FieldDescriptor[];
    defaults?: ContentFormValues;
    submitLabel: string;
    titleLabel?: string;
    bodyLabel?: string;
};

function toInputDateTime(value: unknown): string {
    if (!value || typeof value !== 'string') {
        return '';
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return '';
    }

    const pad = (n: number) => String(n).padStart(2, '0');

    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
        date.getDate(),
    )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

type FormValue = string | boolean | File | null;
type FormData = Record<string, FormValue>;

export function ContentForm({
    action,
    method,
    hasCover,
    cancelHref,
    extras,
    defaults,
    submitLabel,
    titleLabel = 'Judul',
    bodyLabel = 'Isi konten',
}: Props) {
    const initial = useMemo<FormData>(() => {
        const base: FormData = {
            title: (defaults?.title as string) ?? '',
            slug: (defaults?.slug as string) ?? '',
            excerpt: (defaults?.excerpt as string) ?? '',
            body: (defaults?.body as string) ?? '',
            is_published: (defaults?.is_published as boolean) ?? true,
        };

        for (const field of extras) {
            const raw = defaults?.[field.name];

            if (field.type === 'datetime') {
                base[field.name] = toInputDateTime(raw);
            } else if (field.type === 'checkbox') {
                base[field.name] = Boolean(raw);
            } else if (field.type === 'number') {
                base[field.name] =
                    typeof raw === 'number' || typeof raw === 'string'
                        ? String(raw)
                        : '';
            } else {
                base[field.name] = (raw as string) ?? '';
            }
        }

        base.cover = null as File | null;
        base.cover_alt =
            (defaults?.cover_alt as string) ??
            (defaults?.title as string) ??
            '';
        base.remove_cover = false;

        return base;
    }, [defaults, extras]);

    const { data, setData, post, processing, errors, transform, isDirty } =
        useForm(initial);

    const submit = (event: React.FormEvent) => {
        event.preventDefault();

        transform((form) => {
            const out: Record<string, unknown> = { ...form };
            out.is_published = form.is_published ? 1 : 0;
            out.remove_cover = form.remove_cover ? 1 : 0;

            for (const field of extras) {
                if (field.type === 'checkbox') {
                    out[field.name] = form[field.name] ? 1 : 0;
                }
            }

            if (method === 'put') {
                out._method = 'put';
            }

            return out;
        });

        // Send multipart as POST with method spoofing. PHP does not parse
        // multipart/form-data bodies for native PUT requests, which would make
        // every field appear empty server-side.
        post(action, { preserveScroll: true, forceFormData: hasCover });
    };

    return (
        <form onSubmit={submit} className="flex flex-1 flex-col gap-4">
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
                <div className="space-y-4">
                    <TextField
                        id="title"
                        label={titleLabel}
                        value={data.title as string}
                        onChange={(value) => setData('title', value)}
                        error={errors.title}
                        autoFocus
                    />
                    <TextField
                        id="excerpt"
                        label="Ringkasan"
                        optional
                        rows={2}
                        maxLength={500}
                        showCount
                        value={data.excerpt as string}
                        onChange={(value) => setData('excerpt', value)}
                        placeholder="Satu atau dua kalimat untuk kartu dan mesin pencari."
                        error={errors.excerpt}
                    />
                    <Field label={bodyLabel} error={errors.body}>
                        <RichTextEditor
                            name="body"
                            value={data.body as string}
                            onChange={(html) => setData('body', html)}
                        />
                    </Field>
                </div>

                <aside className="space-y-4">
                    <div className={cn(panelClass, 'space-y-4 p-4')}>
                        <CheckField
                            label="Terbitkan"
                            hint="Tampil di portal setelah disimpan."
                            checked={Boolean(data.is_published)}
                            onChange={(checked) =>
                                setData('is_published', checked)
                            }
                            error={errors.is_published}
                        />
                        {extras.map((field) => (
                            <FieldInput
                                key={field.name}
                                field={field}
                                value={data[field.name]}
                                error={errors[field.name]}
                                onChange={(value) => setData(field.name, value)}
                            />
                        ))}
                        <TextField
                            id="slug"
                            label="Slug"
                            optional
                            value={data.slug as string}
                            onChange={(value) => setData('slug', value)}
                            placeholder="otomatis-dari-judul"
                            error={errors.slug}
                        />
                    </div>

                    {hasCover && (
                        <div className={cn(panelClass, 'space-y-3 p-4')}>
                            <p className="text-sm font-medium">Gambar sampul</p>
                            <ThumbnailUploader
                                name="cover"
                                initialUrl={defaults?.cover_url ?? null}
                                error={errors.cover}
                                onChange={(file) => {
                                    setData('cover', file);
                                    setData('remove_cover', file === null);
                                }}
                            />
                            <TextField
                                id="cover_alt"
                                label="Teks alternatif"
                                value={data.cover_alt as string}
                                onChange={(value) =>
                                    setData('cover_alt', value)
                                }
                                placeholder="Deskripsi singkat gambar"
                                error={errors.cover_alt}
                            />
                        </div>
                    )}
                </aside>
            </div>

            <SaveBar
                isDirty={isDirty}
                processing={processing}
                label={submitLabel}
                cancelHref={cancelHref}
            />
        </form>
    );
}

function FieldInput({
    field,
    value,
    error,
    onChange,
}: {
    field: FieldDescriptor;
    value: unknown;
    error?: string;
    onChange: (value: FormValue) => void;
}) {
    const { portalUnits } = usePage().props;

    if (field.type === 'chips') {
        const options = [
            ...portalUnits.map((unit) => ({
                value: unit.level,
                label: unit.level,
            })),
            { value: 'Yayasan', label: 'Yayasan' },
        ].filter(
            (option, index, all) =>
                all.findIndex((item) => item.value === option.value) === index,
        );
        const selected = (typeof value === 'string' ? value : '')
            .split('·')
            .map((item) => item.trim())
            .filter(Boolean);

        const toggle = (optionValue: string) => {
            const next = selected.includes(optionValue)
                ? selected.filter((item) => item !== optionValue)
                : [...selected, optionValue];
            const ordered = options
                .map((option) => option.value)
                .filter((item) => next.includes(item));

            onChange(ordered.join(' · '));
        };

        return (
            <Field label={field.label} hint={field.hint} error={error}>
                <div
                    role="group"
                    aria-label={field.label}
                    className="flex flex-wrap gap-1.5"
                >
                    {options.map((option) => {
                        const active = selected.includes(option.value);

                        return (
                            <button
                                key={option.value}
                                type="button"
                                aria-pressed={active}
                                onClick={() => toggle(option.value)}
                                className={chipClass(active)}
                            >
                                {option.label}
                            </button>
                        );
                    })}
                </div>
            </Field>
        );
    }

    if (field.type === 'checkbox') {
        return (
            <CheckField
                label={field.label}
                hint={field.hint}
                checked={Boolean(value)}
                onChange={onChange}
                error={error}
            />
        );
    }

    if (field.type === 'select') {
        return (
            <Field
                id={field.name}
                label={field.label}
                hint={field.hint}
                error={error}
            >
                <SelectField
                    id={field.name}
                    value={(value as string) ?? ''}
                    onChange={(event) => onChange(event.target.value)}
                >
                    <option value="">—</option>
                    {field.options?.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </SelectField>
            </Field>
        );
    }

    return (
        <TextField
            id={field.name}
            label={field.label}
            hint={field.hint}
            error={error}
            value={(value as string) ?? ''}
            onChange={onChange}
            placeholder={field.placeholder}
            rows={field.type === 'textarea' ? 3 : undefined}
            type={
                field.type === 'datetime'
                    ? 'datetime-local'
                    : field.type === 'number'
                      ? 'number'
                      : 'text'
            }
            min={field.min}
            max={field.max}
        />
    );
}

import { useForm, usePage } from '@inertiajs/react';
import { Save, Send, X } from 'lucide-react';
import { useMemo } from 'react';
import { RichTextEditor } from '@/components/admin/rich-text-editor';
import { ThumbnailUploader } from '@/components/admin/thumbnail-uploader';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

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
    label: string;
    hasCover: boolean;
    cancelHref: string;
    extras: FieldDescriptor[];
    defaults?: ContentFormValues;
    submitLabel: string;
    titleLabel?: string;
    bodyLabel?: string;
};

const fieldClass =
    'border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 h-10 w-full rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px]';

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
    label,
    hasCover,
    cancelHref,
    extras,
    defaults,
    submitLabel,
    titleLabel = 'Judul',
    bodyLabel = 'Isi Konten',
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

    const { data, setData, post, processing, errors, transform } =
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
        <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[1fr_320px]">
            <div className="space-y-6">
                <div className="grid gap-2">
                    <Label htmlFor="title">{titleLabel}</Label>
                    <Input
                        id="title"
                        value={data.title as string}
                        onChange={(event) =>
                            setData('title', event.target.value)
                        }
                        placeholder={`${titleLabel} ${label.toLowerCase()}`}
                        autoFocus
                    />
                    <InputError message={errors.title} />
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="excerpt">
                        Ringkasan{' '}
                        <span className="font-normal text-muted-foreground">
                            (kartu & mesin pencari)
                        </span>
                    </Label>
                    <textarea
                        id="excerpt"
                        value={data.excerpt as string}
                        onChange={(event) =>
                            setData('excerpt', event.target.value)
                        }
                        rows={3}
                        maxLength={500}
                        placeholder="Satu atau dua kalimat yang merangkum isi."
                        className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Opsional, tapi disarankan.</span>
                        <span>{(data.excerpt as string)?.length ?? 0}/500</span>
                    </div>
                    <InputError message={errors.excerpt} />
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="body">{bodyLabel}</Label>
                    <RichTextEditor
                        name="body"
                        value={data.body as string}
                        onChange={(html) => setData('body', html)}
                    />
                    <InputError message={errors.body} />
                </div>
            </div>

            <aside className="space-y-6">
                <div className="space-y-4 rounded-xl border border-hairline bg-surface p-5">
                    {extras.map((field) => (
                        <FieldInput
                            key={field.name}
                            field={field}
                            value={data[field.name]}
                            error={errors[field.name]}
                            onChange={(value) => setData(field.name, value)}
                        />
                    ))}

                    <div className="grid gap-2">
                        <Label htmlFor="slug">
                            Slug{' '}
                            <span className="font-normal text-muted-foreground">
                                (opsional)
                            </span>
                        </Label>
                        <Input
                            id="slug"
                            value={data.slug as string}
                            onChange={(event) =>
                                setData('slug', event.target.value)
                            }
                            placeholder="otomatis-dari-judul"
                        />
                        <InputError message={errors.slug} />
                    </div>
                </div>

                {hasCover && (
                    <div className="space-y-3 rounded-xl border border-hairline bg-surface p-5">
                        <p className="text-sm font-medium text-heading">
                            Gambar sampul
                        </p>
                        <ThumbnailUploader
                            name="cover"
                            initialUrl={defaults?.cover_url ?? null}
                            error={errors.cover}
                            onChange={(file) => {
                                setData('cover', file);
                                setData('remove_cover', file === null);
                            }}
                        />
                        <div className="grid gap-2">
                            <Label htmlFor="cover_alt">Teks alternatif</Label>
                            <Input
                                id="cover_alt"
                                value={data.cover_alt as string}
                                onChange={(event) =>
                                    setData('cover_alt', event.target.value)
                                }
                                placeholder="Deskripsi singkat gambar"
                            />
                            <InputError message={errors.cover_alt} />
                        </div>
                    </div>
                )}

                <div className="space-y-3 rounded-xl border border-hairline bg-surface p-5">
                    <p className="text-sm font-medium text-heading">Status</p>
                    <label className="flex items-start gap-3 text-sm">
                        <input
                            type="checkbox"
                            checked={Boolean(data.is_published)}
                            onChange={(event) =>
                                setData('is_published', event.target.checked)
                            }
                            className="mt-0.5 size-4 rounded border-input"
                        />
                        <span>
                            Terbitkan
                            <span className="block text-xs text-muted-foreground">
                                Tampil di portal publik setelah disimpan.
                            </span>
                        </span>
                    </label>
                </div>

                <div className="flex flex-col gap-2">
                    <Button type="submit" disabled={processing} size="lg">
                        {processing ? (
                            <>
                                <Send className="size-4 animate-pulse" />
                                Menyimpan…
                            </>
                        ) : (
                            <>
                                <Save className="size-4" />
                                {submitLabel}
                            </>
                        )}
                    </Button>
                    <Button asChild variant="ghost" type="button">
                        <a href={cancelHref}>
                            <X className="size-4" />
                            Batal
                        </a>
                    </Button>
                </div>
            </aside>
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
            <div className="grid gap-2">
                <Label>{field.label}</Label>
                <div
                    role="group"
                    aria-label={field.label}
                    className="flex flex-wrap gap-2"
                >
                    {options.map((option) => {
                        const active = selected.includes(option.value);

                        return (
                            <button
                                key={option.value}
                                type="button"
                                aria-pressed={active}
                                onClick={() => toggle(option.value)}
                                className={
                                    'rounded-full border px-3 py-1.5 text-sm transition-colors ' +
                                    (active
                                        ? 'border-primary bg-primary text-primary-foreground'
                                        : 'border-hairline bg-surface-muted text-body hover:border-primary/50')
                                }
                            >
                                {option.label}
                            </button>
                        );
                    })}
                </div>
                {field.hint && (
                    <p className="text-xs text-muted-foreground">
                        {field.hint}
                    </p>
                )}
                <InputError message={error} />
            </div>
        );
    }

    if (field.type === 'checkbox') {
        return (
            <div>
                <label className="flex items-start gap-3 text-sm">
                    <input
                        type="checkbox"
                        checked={Boolean(value)}
                        onChange={(event) => onChange(event.target.checked)}
                        className="mt-0.5 size-4 rounded border-input"
                    />
                    <span>
                        {field.label}
                        {field.hint && (
                            <span className="block text-xs text-muted-foreground">
                                {field.hint}
                            </span>
                        )}
                    </span>
                </label>
                <InputError message={error} />
            </div>
        );
    }

    return (
        <div className="grid gap-2">
            <Label htmlFor={field.name}>{field.label}</Label>
            {field.type === 'textarea' ? (
                <textarea
                    id={field.name}
                    value={(value as string) ?? ''}
                    onChange={(event) => onChange(event.target.value)}
                    placeholder={field.placeholder}
                    rows={3}
                    className={fieldClass}
                />
            ) : field.type === 'select' ? (
                <select
                    id={field.name}
                    value={(value as string) ?? ''}
                    onChange={(event) => onChange(event.target.value)}
                    className={fieldClass}
                >
                    <option value="">—</option>
                    {field.options?.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
            ) : (
                <Input
                    id={field.name}
                    type={
                        field.type === 'datetime'
                            ? 'datetime-local'
                            : field.type === 'number'
                              ? 'number'
                              : 'text'
                    }
                    min={field.min}
                    max={field.max}
                    value={(value as string) ?? ''}
                    onChange={(event) => onChange(event.target.value)}
                    placeholder={field.placeholder}
                />
            )}
            {field.hint && (
                <p className="text-xs text-muted-foreground">{field.hint}</p>
            )}
            <InputError message={error} />
        </div>
    );
}

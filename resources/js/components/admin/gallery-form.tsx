import { useForm } from '@inertiajs/react';
import {
    CheckField,
    Field,
    SaveBar,
    SelectField,
    TextField,
} from '@/components/admin/kit';
import { ThumbnailUploader } from '@/components/admin/thumbnail-uploader';
import { panelClass } from '@/lib/admin-ui';
import { cn } from '@/lib/utils';
import type { GalleryRow } from '@/types/gallery';

type Props = {
    action: string;
    method: 'post' | 'put';
    cancelHref: string;
    submitLabel: string;
    item?: GalleryRow;
};

export function GalleryForm({
    action,
    method,
    cancelHref,
    submitLabel,
    item,
}: Props) {
    const { data, setData, post, processing, errors, transform, isDirty } =
        useForm({
            type: (item?.type ?? 'image') as 'image' | 'video',
            title: item?.title ?? '',
            caption: item?.caption ?? '',
            image: null as File | null,
            youtube_id: item?.youtube_id ?? '',
            is_published: item?.is_published ?? true,
            sort_order: item ? String(item.sort_order) : '0',
            remove_image: false,
        });

    const submit = (event: React.FormEvent) => {
        event.preventDefault();

        transform((form) => ({
            ...form,
            is_published: form.is_published ? 1 : 0,
            remove_image: form.remove_image ? 1 : 0,
            ...(method === 'put' ? { _method: 'put' } : {}),
        }));

        // Multipart must be sent as POST with spoofing: PHP cannot parse a
        // native PUT multipart body, so fields would look empty to Laravel.
        post(action, { preserveScroll: true, forceFormData: true });
    };

    return (
        <form onSubmit={submit} className="flex flex-1 flex-col gap-4">
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
                <div className="space-y-4">
                    <TextField
                        id="title"
                        label="Judul"
                        value={data.title}
                        onChange={(value) => setData('title', value)}
                        error={errors.title}
                        autoFocus
                    />
                    <TextField
                        id="caption"
                        label="Keterangan"
                        optional
                        rows={2}
                        maxLength={500}
                        value={data.caption}
                        onChange={(value) => setData('caption', value)}
                        placeholder="Tampil saat foto atau video dibuka."
                        error={errors.caption}
                    />

                    {data.type === 'video' && (
                        <div className="space-y-3">
                            <TextField
                                id="youtube_id"
                                label="ID video YouTube"
                                value={data.youtube_id}
                                onChange={(value) =>
                                    setData('youtube_id', value)
                                }
                                placeholder="mis. dQw4w9WgXcQ"
                                hint="Bagian setelah youtube.com/watch?v="
                                error={errors.youtube_id}
                            />
                            {data.youtube_id.length > 3 && (
                                <img
                                    src={`https://i.ytimg.com/vi/${data.youtube_id}/hqdefault.jpg`}
                                    alt="Pratinjau video"
                                    className="aspect-video w-full max-w-sm rounded-md object-cover"
                                />
                            )}
                        </div>
                    )}
                    {/* Tetap terpasang saat jenis diganti supaya foto yang
                        sudah dipilih tidak hilang. */}
                    <Field
                        label="Foto"
                        className={cn(data.type === 'video' && 'hidden')}
                    >
                        <ThumbnailUploader
                            name="image"
                            label="Unggah foto"
                            initialUrl={item?.image_url ?? null}
                            error={errors.image}
                            onChange={(file) =>
                                setData((form) => ({
                                    ...form,
                                    image: file,
                                    remove_image: file === null,
                                }))
                            }
                        />
                    </Field>
                </div>

                <aside className={cn(panelClass, 'space-y-4 self-start p-4')}>
                    <CheckField
                        label="Tampilkan"
                        hint="Muncul di galeri portal publik."
                        checked={data.is_published}
                        onChange={(checked) => setData('is_published', checked)}
                        error={errors.is_published}
                    />
                    <Field id="type" label="Jenis" error={errors.type}>
                        <SelectField
                            id="type"
                            value={data.type}
                            onChange={(event) =>
                                setData(
                                    'type',
                                    event.target.value as 'image' | 'video',
                                )
                            }
                        >
                            <option value="image">Foto</option>
                            <option value="video">Video YouTube</option>
                        </SelectField>
                    </Field>
                    <TextField
                        id="sort_order"
                        label="Urutan"
                        type="number"
                        min={0}
                        max={9999}
                        value={data.sort_order}
                        onChange={(value) => setData('sort_order', value)}
                        hint="Angka kecil tampil lebih dulu."
                        error={errors.sort_order}
                    />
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

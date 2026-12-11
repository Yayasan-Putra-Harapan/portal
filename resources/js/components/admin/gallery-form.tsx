import { useForm } from '@inertiajs/react';
import {
    ImageIcon,
    Link2,
    Save,
    Send,
    Trash2,
    UploadCloud,
    X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { GalleryRow } from '@/types/gallery';

type Props = {
    action: string;
    method: 'post' | 'put';
    cancelHref: string;
    submitLabel: string;
    item?: GalleryRow;
};

const fieldClass =
    'border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 h-10 w-full rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px]';

export function GalleryForm({
    action,
    method,
    cancelHref,
    submitLabel,
    item,
}: Props) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [preview, setPreview] = useState<string | null>(
        item?.image_url ?? null,
    );
    const [dragging, setDragging] = useState(false);

    const { data, setData, post, processing, errors, transform } = useForm({
        type: (item?.type ?? 'image') as 'image' | 'video',
        title: item?.title ?? '',
        caption: item?.caption ?? '',
        image: null as File | null,
        youtube_id: item?.youtube_id ?? '',
        is_published: item?.is_published ?? true,
        sort_order: item ? String(item.sort_order) : '0',
        remove_image: false,
    });

    const accept = (file: File | undefined) => {
        if (!file) {
            return;
        }

        setPreview(URL.createObjectURL(file));
        setData('image', file);
        setData('remove_image', false);
    };

    const clearImage = () => {
        setPreview(null);
        setData('image', null);
        setData('remove_image', true);

        if (inputRef.current) {
            inputRef.current.value = '';
        }
    };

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
        <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[1fr_320px]">
            <div className="space-y-6">
                <div className="grid gap-2">
                    <Label htmlFor="title">Judul</Label>
                    <Input
                        id="title"
                        value={data.title}
                        onChange={(event) =>
                            setData('title', event.target.value)
                        }
                        placeholder="Judul item galeri"
                        autoFocus
                    />
                    <InputError message={errors.title} />
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="caption">
                        Keterangan{' '}
                        <span className="font-normal text-muted-foreground">
                            (opsional)
                        </span>
                    </Label>
                    <textarea
                        id="caption"
                        value={data.caption}
                        onChange={(event) =>
                            setData('caption', event.target.value)
                        }
                        rows={2}
                        maxLength={500}
                        placeholder="Keterangan singkat yang tampil di modal."
                        className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    />
                    <InputError message={errors.caption} />
                </div>

                {data.type === 'video' ? (
                    <div className="grid gap-2">
                        <Label htmlFor="youtube_id">
                            <Link2 className="mr-1 inline size-4" />
                            ID Video YouTube
                        </Label>
                        <Input
                            id="youtube_id"
                            value={data.youtube_id}
                            onChange={(event) =>
                                setData('youtube_id', event.target.value)
                            }
                            placeholder="mis. dQw4w9WgXcQ"
                        />
                        <p className="text-xs text-muted-foreground">
                            Ambil dari URL: youtube.com/watch?v=
                            <strong>ID</strong>
                        </p>
                        <InputError message={errors.youtube_id} />
                        {data.youtube_id.length > 3 && (
                            <img
                                src={`https://i.ytimg.com/vi/${data.youtube_id}/hqdefault.jpg`}
                                alt="Pratinjau video"
                                className="mt-2 aspect-video w-full max-w-sm rounded-lg object-cover"
                            />
                        )}
                    </div>
                ) : (
                    <div className="grid gap-2">
                        <Label>Foto</Label>
                        <input
                            ref={inputRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={(event) =>
                                accept(event.target.files?.[0])
                            }
                        />
                        <input
                            type="hidden"
                            name="remove_image"
                            value={data.remove_image ? '1' : '0'}
                        />

                        {preview ? (
                            <div className="group relative overflow-hidden rounded-xl border border-hairline bg-surface">
                                <img
                                    src={preview}
                                    alt="Pratinjau"
                                    className="aspect-[16/10] w-full object-cover"
                                />
                                <div className="absolute inset-x-0 bottom-0 flex justify-between gap-2 bg-black/60 p-2 opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            inputRef.current?.click()
                                        }
                                        className="inline-flex items-center gap-1.5 rounded-md bg-surface/90 px-2.5 py-1 text-xs font-medium text-heading"
                                    >
                                        <UploadCloud className="size-3.5" />
                                        Ganti
                                    </button>
                                    <button
                                        type="button"
                                        onClick={clearImage}
                                        className="inline-flex items-center gap-1.5 rounded-md bg-surface/90 px-2.5 py-1 text-xs font-medium text-destructive"
                                    >
                                        <Trash2 className="size-3.5" />
                                        Hapus
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <button
                                type="button"
                                onClick={() => inputRef.current?.click()}
                                onDragOver={(event) => {
                                    event.preventDefault();
                                    setDragging(true);
                                }}
                                onDragLeave={() => setDragging(false)}
                                onDrop={(event) => {
                                    event.preventDefault();
                                    setDragging(false);
                                    accept(event.dataTransfer.files?.[0]);
                                }}
                                className={
                                    'flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-10 text-center transition-colors ' +
                                    (dragging
                                        ? 'border-forest bg-forest/5'
                                        : 'border-hairline bg-surface-muted hover:border-primary/60 hover:bg-surface-muted')
                                }
                            >
                                <span className="flex size-10 items-center justify-center rounded-full bg-surface text-primary ring-1 ring-hairline">
                                    <ImageIcon className="size-5" />
                                </span>
                                <span className="text-sm font-medium text-heading">
                                    Unggah foto
                                </span>
                                <span className="text-xs text-subtle">
                                    Tarik ke sini atau klik · JPG, PNG, WEBP ·
                                    maks 4 MB · minimal 400×300
                                </span>
                            </button>
                        )}
                        <InputError message={errors.image} />
                    </div>
                )}
            </div>

            <aside className="space-y-6">
                <div className="space-y-4 rounded-xl border border-hairline bg-surface p-5">
                    <div className="grid gap-2">
                        <Label htmlFor="type">Jenis</Label>
                        <select
                            id="type"
                            value={data.type}
                            onChange={(event) =>
                                setData(
                                    'type',
                                    event.target.value as 'image' | 'video',
                                )
                            }
                            className={fieldClass}
                        >
                            <option value="image">Foto</option>
                            <option value="video">Video YouTube</option>
                        </select>
                        <InputError message={errors.type} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="sort_order">Urutan</Label>
                        <Input
                            id="sort_order"
                            type="number"
                            min={0}
                            max={9999}
                            value={data.sort_order}
                            onChange={(event) =>
                                setData('sort_order', event.target.value)
                            }
                        />
                        <p className="text-xs text-muted-foreground">
                            Angka kecil tampil lebih dulu.
                        </p>
                        <InputError message={errors.sort_order} />
                    </div>

                    <label className="flex items-start gap-3 text-sm">
                        <input
                            type="checkbox"
                            checked={data.is_published}
                            onChange={(event) =>
                                setData('is_published', event.target.checked)
                            }
                            className="mt-0.5 size-4 rounded border-input"
                        />
                        <span>
                            Tampilkan di beranda
                            <span className="block text-xs text-muted-foreground">
                                Muncul di galeri portal publik.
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

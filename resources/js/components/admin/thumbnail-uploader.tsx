import { ImageIcon, Trash2, UploadCloud } from 'lucide-react';
import { useRef, useState } from 'react';

type Props = {
    name: string;
    initialUrl?: string | null;
    error?: string;
    onChange?: (file: File | null) => void;
};

export function ThumbnailUploader({
    name,
    initialUrl,
    error,
    onChange,
}: Props) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [preview, setPreview] = useState<string | null>(initialUrl ?? null);
    const [removed, setRemoved] = useState(false);
    const [dragging, setDragging] = useState(false);

    const accept = (file: File | undefined) => {
        if (!file) {
            return;
        }

        const url = URL.createObjectURL(file);
        setPreview(url);
        setRemoved(false);
        onChange?.(file);
    };

    const clear = () => {
        setPreview(null);
        setRemoved(true);
        onChange?.(null);

        if (inputRef.current) {
            inputRef.current.value = '';
        }
    };

    return (
        <div className="space-y-2">
            <input
                ref={inputRef}
                type="file"
                name={name}
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(event) => accept(event.target.files?.[0])}
            />
            <input
                type="hidden"
                name="remove_cover"
                value={removed ? '1' : '0'}
            />

            {preview ? (
                <div className="group relative overflow-hidden rounded-xl border border-hairline bg-surface">
                    <img
                        src={preview}
                        alt="Pratinjau sampul"
                        className="aspect-[16/10] w-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 flex justify-between gap-2 bg-black/60 p-2 opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
                        <button
                            type="button"
                            onClick={() => inputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 rounded-md bg-surface/90 px-2.5 py-1 text-xs font-medium text-heading"
                        >
                            <UploadCloud className="size-3.5" />
                            Ganti
                        </button>
                        <button
                            type="button"
                            onClick={clear}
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
                        Unggah gambar sampul
                    </span>
                    <span className="text-xs text-subtle">
                        Tarik ke sini atau klik · JPG, PNG, WEBP · maks 4 MB ·
                        minimal 400×300
                    </span>
                </button>
            )}

            {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
    );
}

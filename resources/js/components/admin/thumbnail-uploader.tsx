import { ImageUp } from 'lucide-react';
import { useRef, useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type Props = {
    name: string;
    initialUrl?: string | null;
    error?: string;
    label?: string;
    onChange?: (file: File | null) => void;
};

export function ThumbnailUploader({
    name,
    initialUrl,
    error,
    label = 'Unggah gambar sampul',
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
                <div className="space-y-2">
                    <img
                        src={preview}
                        alt="Pratinjau"
                        className="aspect-[16/10] w-full max-w-md rounded-md border border-border object-cover"
                    />
                    <div className="flex gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => inputRef.current?.click()}
                        >
                            Ganti
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={clear}
                            className="text-destructive hover:text-destructive"
                        >
                            Hapus gambar
                        </Button>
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
                    className={cn(
                        'flex w-full items-center gap-3 rounded-md border border-dashed border-input px-4 py-5 text-left outline-none hover:border-primary hover:bg-accent focus-visible:border-primary focus-visible:bg-accent',
                        dragging && 'border-primary bg-accent',
                    )}
                >
                    <ImageUp className="size-5 shrink-0 text-primary" />
                    <span>
                        <span className="block text-sm font-medium">
                            {label}
                        </span>
                        <span className="block text-[13px] text-muted-foreground">
                            Klik atau tarik ke sini. JPG, PNG, atau WEBP, maks 4
                            MB, minimal 400×300.
                        </span>
                    </span>
                </button>
            )}

            <InputError message={error} />
        </div>
    );
}

import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import TextAlign from '@tiptap/extension-text-align';
import { Placeholder } from '@tiptap/extensions';
import {
    Bold,
    Code,
    Heading1,
    Heading2,
    Heading3,
    ImagePlus,
    Italic,
    Link2,
    List,
    ListOrdered,
    Minus,
    Quote,
    Redo2,
    Strikethrough,
    Underline as UnderlineIcon,
    Undo2,
    Unlink,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Input } from '@/components/ui/input';

type Props = {
    name: string;
    value: string;
    onChange: (html: string) => void;
    placeholder?: string;
};

type ToolbarButtonProps = {
    editor: Editor;
    label: string;
    active?: boolean;
    disabled?: boolean;
    onClick: () => void;
    children: React.ReactNode;
};

function ToolbarButton({
    label,
    active,
    disabled,
    onClick,
    children,
}: ToolbarButtonProps) {
    return (
        <button
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={active}
            disabled={disabled}
            onClick={onClick}
            className={
                'flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-strong disabled:opacity-40 ' +
                (active ? 'bg-surface-strong text-primary' : '')
            }
        >
            {children}
        </button>
    );
}

function Divider() {
    return <span className="mx-1 h-5 w-px bg-hairline" aria-hidden="true" />;
}

export function RichTextEditor({
    name,
    value,
    onChange,
    placeholder = 'Tulis isi konten di sini…',
}: Props) {
    const [linkUrl, setLinkUrl] = useState('');
    const [showLink, setShowLink] = useState(false);
    const onChangeRef = useRef(onChange);
    const hiddenRef = useRef<HTMLInputElement>(null);
    const fileRef = useRef<HTMLInputElement>(null);

    onChangeRef.current = onChange;

    const editor = useEditor({
        immediatelyRender: false,
        extensions: [
            StarterKit.configure({
                heading: { levels: [1, 2, 3] },
                link: false,
            }),
            Image.configure({ inline: false, allowBase64: true }),
            Link.configure({
                openOnClick: false,
                autolink: true,
                HTMLAttributes: { rel: 'noopener noreferrer' },
            }),
            TextAlign.configure({ types: ['heading', 'paragraph'] }),
            Placeholder.configure({ placeholder }),
        ],
        content: value,
        editorProps: {
            attributes: {
                class: 'prose-portal focus:outline-none',
            },
        },
        onUpdate: ({ editor }) => {
            const html = editor.getHTML();

            if (hiddenRef.current) {
                hiddenRef.current.value = html;
            }

            onChangeRef.current(html);
        },
    });

    // Keep the editor in sync when the incoming value changes from outside
    // (e.g. after an Inertia validation round-trip), without clobbering the
    // cursor while the user is typing.
    useEffect(() => {
        if (editor && value !== editor.getHTML()) {
            editor.commands.setContent(value, { emitUpdate: false });
        }
    }, [editor, value]);

    if (!editor) {
        return (
            <div className="h-80 animate-pulse rounded-lg bg-surface-muted" />
        );
    }

    const openLink = () => {
        const previous = editor.getAttributes('link').href as
            | string
            | undefined;
        setLinkUrl(previous ?? '');
        setShowLink(true);
    };

    const applyLink = () => {
        const url = linkUrl.trim();

        if (url === '') {
            editor.chain().focus().extendMarkRange('link').unsetLink().run();
        } else {
            editor
                .chain()
                .focus()
                .extendMarkRange('link')
                .setLink({ href: url })
                .run();
        }

        setShowLink(false);
    };

    const onPickImage = (file: File | undefined) => {
        if (!file) {
            return;
        }

        const reader = new FileReader();

        reader.onload = () => {
            if (typeof reader.result === 'string') {
                editor.chain().focus().setImage({ src: reader.result }).run();
            }
        };

        reader.readAsDataURL(file);
    };

    return (
        <div className="tiptap-editor overflow-hidden rounded-md border border-input bg-card focus-within:border-ring">
            <input
                ref={hiddenRef}
                type="hidden"
                name={name}
                value={value}
                readOnly
            />
            <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => {
                    onPickImage(event.target.files?.[0]);
                    event.target.value = '';
                }}
            />

            <div className="flex flex-wrap items-center gap-0.5 border-b border-hairline bg-muted px-1.5 py-1">
                <ToolbarButton
                    editor={editor}
                    label="Tebal"
                    active={editor.isActive('bold')}
                    onClick={() => editor.chain().focus().toggleBold().run()}
                >
                    <Bold className="size-4" />
                </ToolbarButton>
                <ToolbarButton
                    editor={editor}
                    label="Miring"
                    active={editor.isActive('italic')}
                    onClick={() => editor.chain().focus().toggleItalic().run()}
                >
                    <Italic className="size-4" />
                </ToolbarButton>
                <ToolbarButton
                    editor={editor}
                    label="Garis bawah"
                    active={editor.isActive('underline')}
                    onClick={() =>
                        editor.chain().focus().toggleUnderline().run()
                    }
                >
                    <UnderlineIcon className="size-4" />
                </ToolbarButton>
                <ToolbarButton
                    editor={editor}
                    label="Coret"
                    active={editor.isActive('strike')}
                    onClick={() => editor.chain().focus().toggleStrike().run()}
                >
                    <Strikethrough className="size-4" />
                </ToolbarButton>

                <Divider />

                <ToolbarButton
                    editor={editor}
                    label="Judul 1"
                    active={editor.isActive('heading', { level: 1 })}
                    onClick={() =>
                        editor.chain().focus().toggleHeading({ level: 1 }).run()
                    }
                >
                    <Heading1 className="size-4" />
                </ToolbarButton>
                <ToolbarButton
                    editor={editor}
                    label="Judul 2"
                    active={editor.isActive('heading', { level: 2 })}
                    onClick={() =>
                        editor.chain().focus().toggleHeading({ level: 2 }).run()
                    }
                >
                    <Heading2 className="size-4" />
                </ToolbarButton>
                <ToolbarButton
                    editor={editor}
                    label="Judul 3"
                    active={editor.isActive('heading', { level: 3 })}
                    onClick={() =>
                        editor.chain().focus().toggleHeading({ level: 3 }).run()
                    }
                >
                    <Heading3 className="size-4" />
                </ToolbarButton>

                <Divider />

                <ToolbarButton
                    editor={editor}
                    label="Daftar berbutir"
                    active={editor.isActive('bulletList')}
                    onClick={() =>
                        editor.chain().focus().toggleBulletList().run()
                    }
                >
                    <List className="size-4" />
                </ToolbarButton>
                <ToolbarButton
                    editor={editor}
                    label="Daftar bernomor"
                    active={editor.isActive('orderedList')}
                    onClick={() =>
                        editor.chain().focus().toggleOrderedList().run()
                    }
                >
                    <ListOrdered className="size-4" />
                </ToolbarButton>
                <ToolbarButton
                    editor={editor}
                    label="Kutipan"
                    active={editor.isActive('blockquote')}
                    onClick={() =>
                        editor.chain().focus().toggleBlockquote().run()
                    }
                >
                    <Quote className="size-4" />
                </ToolbarButton>
                <ToolbarButton
                    editor={editor}
                    label="Kode"
                    active={editor.isActive('code')}
                    onClick={() => editor.chain().focus().toggleCode().run()}
                >
                    <Code className="size-4" />
                </ToolbarButton>
                <ToolbarButton
                    editor={editor}
                    label="Garis pemisah"
                    onClick={() =>
                        editor.chain().focus().setHorizontalRule().run()
                    }
                >
                    <Minus className="size-4" />
                </ToolbarButton>

                <Divider />

                <ToolbarButton
                    editor={editor}
                    label="Tautan"
                    active={editor.isActive('link')}
                    onClick={openLink}
                >
                    <Link2 className="size-4" />
                </ToolbarButton>
                {editor.isActive('link') && (
                    <ToolbarButton
                        editor={editor}
                        label="Hapus tautan"
                        onClick={() => editor.chain().focus().unsetLink().run()}
                    >
                        <Unlink className="size-4" />
                    </ToolbarButton>
                )}
                <ToolbarButton
                    editor={editor}
                    label="Sisipkan gambar"
                    onClick={() => fileRef.current?.click()}
                >
                    <ImagePlus className="size-4" />
                </ToolbarButton>

                <Divider />

                <ToolbarButton
                    editor={editor}
                    label="Urungkan"
                    disabled={!editor.can().undo()}
                    onClick={() => editor.chain().focus().undo().run()}
                >
                    <Undo2 className="size-4" />
                </ToolbarButton>
                <ToolbarButton
                    editor={editor}
                    label="Ulangi"
                    disabled={!editor.can().redo()}
                    onClick={() => editor.chain().focus().redo().run()}
                >
                    <Redo2 className="size-4" />
                </ToolbarButton>
            </div>

            {showLink && (
                <div className="flex items-center gap-2 border-b border-hairline bg-surface px-3 py-2">
                    <Input
                        autoFocus
                        value={linkUrl}
                        onChange={(event) => setLinkUrl(event.target.value)}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                                event.preventDefault();
                                applyLink();
                            }

                            if (event.key === 'Escape') {
                                setShowLink(false);
                            }
                        }}
                        placeholder="https://…"
                        className="h-8 text-sm"
                    />
                    <button
                        type="button"
                        onClick={applyLink}
                        className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground"
                    >
                        Terapkan
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowLink(false)}
                        className="rounded-md px-2 py-1.5 text-sm text-subtle"
                    >
                        Batal
                    </button>
                </div>
            )}

            <EditorContent editor={editor} className="px-4 py-3" />
        </div>
    );
}

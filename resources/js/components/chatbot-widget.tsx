import { useRef, useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import { gsap, prefersReducedMotion, useGSAP } from '@/lib/gsap';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ask } from '@/routes/chatbot';

type ChatMessage = {
    role: 'user' | 'assistant';
    text: string;
    refused?: boolean;
    sources?: number;
};

const greeting =
    'Halo! Saya asisten virtual yayasan. Silakan tanyakan informasi seputar profil, program, berita, atau pengumuman.';

function stripMarkdown(text: string): string {
    return text
        .replace(/\*\*(.+?)\*\*/g, '$1')
        .replace(/__(.+?)__/g, '$1')
        .replace(/`([^`]+)`/g, '$1');
}

export default function ChatbotWidget() {
    const [open, setOpen] = useState(false);
    const [message, setMessage] = useState('');
    const [messages, setMessages] = useState<ChatMessage[]>([
        { role: 'assistant', text: greeting },
    ]);
    const [loading, setLoading] = useState(false);
    const listRef = useRef<HTMLDivElement>(null);
    const panelRef = useRef<HTMLElement>(null);

    // Animasi buka/tutup panel chat.
    useGSAP(
        () => {
            if (!open || !panelRef.current || prefersReducedMotion()) {
                return;
            }

            gsap.from(panelRef.current, {
                opacity: 0,
                y: 16,
                scale: 0.96,
                transformOrigin: 'bottom right',
                duration: 0.35,
                ease: 'power3.out',
            });
        },
        { dependencies: [open] },
    );

    const scrollToBottom = () => {
        requestAnimationFrame(() => {
            listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
        });
    };

    const send = async (event: React.FormEvent) => {
        event.preventDefault();

        const question = message.trim();

        if (!question || loading) {
            return;
        }

        setMessages((previous) => [
            ...previous,
            { role: 'user', text: question },
        ]);
        setMessage('');
        setLoading(true);
        scrollToBottom();

        try {
            const token =
                document.querySelector<HTMLMetaElement>(
                    'meta[name="csrf-token"]',
                )?.content ?? '';

            const response = await fetch(ask.url(), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': token,
                },
                body: JSON.stringify({ message: question }),
            });

            const data = await response.json();

            setMessages((previous) => [
                ...previous,
                {
                    role: 'assistant',
                    text: response.ok
                        ? stripMarkdown(data.answer)
                        : 'Maaf, terjadi kendala saat memproses pertanyaan. Silakan coba lagi.',
                    refused: response.ok ? Boolean(data.refused) : false,
                    sources: response.ok
                        ? (data.sources as string[] | undefined)?.length
                        : undefined,
                },
            ]);
        } catch {
            setMessages((previous) => [
                ...previous,
                {
                    role: 'assistant',
                    text: 'Maaf, koneksi sedang bermasalah. Silakan coba lagi.',
                },
            ]);
        } finally {
            setLoading(false);
            scrollToBottom();
        }
    };

    return (
        <>
            {open && (
                <section
                    ref={panelRef}
                    aria-label="Asisten virtual yayasan"
                    className="fixed right-4 bottom-20 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-3xl border border-line bg-paper shadow-xl"
                >
                    <header className="flex items-center justify-between border-b border-line px-4 py-3">
                        <div>
                            <p className="text-sm font-semibold">
                                Asisten Virtual
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Basis data resmi yayasan
                            </p>
                        </div>
                        <Button
                            variant="ghost"
                            size="sm"
                            aria-label="Tutup chat"
                            onClick={() => setOpen(false)}
                        >
                            <X className="size-4" />
                        </Button>
                    </header>

                    <div
                        ref={listRef}
                        aria-live="polite"
                        className="flex max-h-80 flex-col gap-3 overflow-y-auto px-4 py-3"
                    >
                        {messages.map((chatMessage, index) => (
                            <div
                                key={index}
                                className={
                                    chatMessage.role === 'user'
                                        ? 'ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-forest px-3 py-2 text-sm text-bone'
                                        : 'mr-auto max-w-[85%] rounded-2xl rounded-bl-md bg-sand/70 px-3 py-2 text-sm whitespace-pre-line'
                                }
                            >
                                {chatMessage.text}
                                {chatMessage.role === 'assistant' &&
                                    chatMessage.sources !== undefined &&
                                    chatMessage.sources > 0 &&
                                    !chatMessage.refused && (
                                        <p className="mt-1.5 flex items-center gap-1 text-[0.7rem] text-forest/70">
                                            <span className="inline-block size-1.5 rounded-full bg-moss" />
                                            Bersumber dari {chatMessage.sources}{' '}
                                            potongan basis data yayasan
                                        </p>
                                    )}
                            </div>
                        ))}

                        {loading && (
                            <div className="mr-auto flex items-center gap-1 bg-sand/70 px-3 py-2">
                                <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.2s]" />
                                <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.1s]" />
                                <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground" />
                                <span className="sr-only">
                                    Asisten sedang mengetik
                                </span>
                            </div>
                        )}
                    </div>

                    <form
                        onSubmit={send}
                        className="flex items-center gap-2 border-t border-line px-3 py-3"
                    >
                        <Input
                            value={message}
                            onChange={(event) => setMessage(event.target.value)}
                            placeholder="Tulis pertanyaan Anda..."
                            aria-label="Pertanyaan untuk asisten"
                            maxLength={500}
                            className="border-line bg-paper"
                        />
                        <Button
                            type="submit"
                            size="sm"
                            disabled={loading || message.trim().length < 3}
                            aria-label="Kirim pertanyaan"
                            className="bg-forest text-bone hover:bg-forest-deep"
                        >
                            <Send className="size-4" />
                        </Button>
                    </form>
                </section>
            )}

            <Button
                type="button"
                onClick={() => setOpen((previous) => !previous)}
                aria-label={
                    open ? 'Tutup asisten virtual' : 'Buka asisten virtual'
                }
                className="fixed right-4 bottom-4 z-50 size-12 rounded-full bg-forest text-bone shadow-lg hover:bg-forest-deep"
            >
                {open ? (
                    <X className="size-5" />
                ) : (
                    <MessageCircle className="size-5" />
                )}
            </Button>
        </>
    );
}

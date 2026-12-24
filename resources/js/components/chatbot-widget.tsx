import { Link, usePage } from '@inertiajs/react';
import { useRef, useState } from 'react';
import {
    ExternalLink,
    MessageCircle,
    Phone,
    Send,
    ThumbsDown,
    ThumbsUp,
    X,
} from 'lucide-react';
import { gsap, prefersReducedMotion, useGSAP } from '@/lib/gsap';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { readChatStream, type ChatLink } from '@/lib/chat-stream';
import { rate, stream } from '@/routes/chatbot';

type ChatMessage = {
    role: 'user' | 'assistant';
    text: string;
    refused?: boolean;
    links?: ChatLink[];
    token?: string | null;
    rating?: 1 | -1;
    failed?: boolean;
};

const greeting =
    'Halo! Selamat datang di Asisten Virtual Yayasan Pendidikan Islam Putra Harapan Purwokerto. Saya siap membantu informasi seputar profil yayasan, program pendidikan, berita, pengumuman, dan agenda. Silakan tanya apa saja, ya.';

const suggestions = [
    {
        label: 'Visi & Misi',
        question:
            'Apa visi dan misi Yayasan Pendidikan Islam Putra Harapan Purwokerto?',
    },
    {
        label: 'Program Pendidikan',
        question:
            'Program pendidikan apa saja yang tersedia di Yayasan Pendidikan Islam Putra Harapan Purwokerto?',
    },
    {
        label: 'Agenda Terdekat',
        question:
            'Agenda apa saja yang akan datang di Yayasan Pendidikan Islam Putra Harapan Purwokerto?',
    },
];

function stripMarkdown(text: string): string {
    return text
        .replace(/\*\*(.+?)\*\*/g, '$1')
        .replace(/__(.+?)__/g, '$1')
        .replace(/`([^`]+)`/g, '$1');
}

function postJson(url: string, body: unknown): Promise<Response> {
    const token =
        document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')
            ?.content ?? '';

    return fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            'X-CSRF-TOKEN': token,
        },
        body: JSON.stringify(body),
    });
}

/** Ubah nomor lokal (08…) ke format internasional untuk wa.me. */
function whatsappUrl(phone: string): string {
    return `https://wa.me/${phone.replace(/\D/g, '').replace(/^0/, '62')}`;
}

const chipClass =
    'inline-flex items-center gap-1 rounded-full border border-line bg-paper px-2.5 py-1 text-xs font-medium text-forest transition-colors hover:bg-sand focus-visible:ring-2 focus-visible:ring-forest/30 focus-visible:outline-none';

export default function ChatbotWidget() {
    const { contact } = usePage().props;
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

    const askQuestion = async (rawQuestion: string) => {
        const question = rawQuestion.trim();

        if (!question || loading) {
            return;
        }

        // Percakapan terakhir dikirim agar pertanyaan lanjutan bisa dipahami.
        const history = messages
            .slice(1)
            .filter((item) => !item.failed)
            .slice(-6)
            .map(({ role, text }) => ({ role, text: text.slice(0, 3000) }));

        setMessages((previous) => [
            ...previous,
            { role: 'user', text: question },
        ]);
        setMessage('');
        setLoading(true);
        scrollToBottom();

        // Balasan ditambahkan saat potongan pertama tiba, lalu terus diperbarui.
        const replyIndex = messages.length + 1;
        const updateReply = (patch: Partial<ChatMessage>) => {
            setMessages((previous) => {
                const current: ChatMessage = previous[replyIndex] ?? {
                    role: 'assistant',
                    text: '',
                };

                return [
                    ...previous.slice(0, replyIndex),
                    { ...current, ...patch },
                ];
            });
            scrollToBottom();
        };
        let text = '';

        try {
            const response = await postJson(stream.url(), {
                message: question,
                history,
            });
            const outcome = await readChatStream(response, (delta) => {
                text += delta;
                updateReply({ text });
            });

            updateReply({
                refused: outcome.refused,
                links: outcome.links,
                token: outcome.token,
            });
        } catch {
            updateReply({
                text: 'Maaf, saya sedang kesulitan menjawab. Silakan coba lagi sebentar lagi, ya.',
                failed: true,
            });
        } finally {
            setLoading(false);
            scrollToBottom();
        }
    };

    const rateAnswer = async (index: number, rating: 1 | -1) => {
        const { token, rating: previousRating } = messages[index];

        if (!token || previousRating === rating) {
            return;
        }

        const setRating = (value: ChatMessage['rating']) =>
            setMessages((previous) =>
                previous.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, rating: value } : item,
                ),
            );

        setRating(rating);

        try {
            const response = await postJson(rate.url(token), { rating });

            if (!response.ok) {
                setRating(previousRating);
            }
        } catch {
            setRating(previousRating);
        }
    };

    const send = (event: React.FormEvent) => {
        event.preventDefault();
        void askQuestion(message);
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
                        aria-busy={loading}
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
                                {chatMessage.role === 'assistant'
                                    ? stripMarkdown(chatMessage.text)
                                    : chatMessage.text}

                                {Boolean(chatMessage.links?.length) && (
                                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                        <span className="text-xs text-forest/70">
                                            Sumber:
                                        </span>
                                        {chatMessage.links?.map((link) => (
                                            <Link
                                                key={link.url}
                                                href={link.url}
                                                className={chipClass}
                                            >
                                                {link.title}
                                            </Link>
                                        ))}
                                    </div>
                                )}

                                {(chatMessage.refused ||
                                    chatMessage.failed) && (
                                    <div className="mt-2 flex flex-wrap gap-1.5">
                                        <a
                                            href={whatsappUrl(
                                                contact.ppdb_phone,
                                            )}
                                            target="_blank"
                                            rel="noreferrer"
                                            className={chipClass}
                                        >
                                            <MessageCircle className="size-3" />
                                            WhatsApp PPDB
                                        </a>
                                        <a
                                            href={`tel:${contact.phone.replace(/\D/g, '')}`}
                                            className={chipClass}
                                        >
                                            <Phone className="size-3" />
                                            Telepon kantor
                                        </a>
                                        <a
                                            href={contact.ppdb_url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className={chipClass}
                                        >
                                            <ExternalLink className="size-3" />
                                            Situs PPDB
                                        </a>
                                    </div>
                                )}

                                {chatMessage.token && (
                                    <div className="mt-2 flex items-center gap-1 text-xs text-forest/70">
                                        {chatMessage.rating
                                            ? 'Terima kasih atas penilaiannya.'
                                            : 'Apakah ini membantu?'}
                                        {([1, -1] as const).map((rating) => (
                                            <button
                                                key={rating}
                                                type="button"
                                                aria-label={
                                                    rating === 1
                                                        ? 'Jawaban membantu'
                                                        : 'Jawaban tidak membantu'
                                                }
                                                aria-pressed={
                                                    chatMessage.rating ===
                                                    rating
                                                }
                                                onClick={() =>
                                                    void rateAnswer(
                                                        index,
                                                        rating,
                                                    )
                                                }
                                                className="rounded-full p-1.5 transition-colors hover:bg-paper focus-visible:ring-2 focus-visible:ring-forest/30 focus-visible:outline-none aria-pressed:bg-forest aria-pressed:text-bone"
                                            >
                                                {rating === 1 ? (
                                                    <ThumbsUp className="size-3.5" />
                                                ) : (
                                                    <ThumbsDown className="size-3.5" />
                                                )}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}

                        {loading && messages.at(-1)?.role === 'user' && (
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

                    <div className="border-t border-line">
                        {messages.length === 1 && !loading && (
                            <div className="flex flex-wrap gap-1.5 px-3 pt-3">
                                {suggestions.map((suggestion) => (
                                    <button
                                        key={suggestion.label}
                                        type="button"
                                        onClick={() =>
                                            void askQuestion(
                                                suggestion.question,
                                            )
                                        }
                                        className="rounded-full border border-line bg-paper px-2.5 py-1 text-xs font-medium text-forest transition-colors hover:bg-sand/70 focus-visible:ring-2 focus-visible:ring-forest/30 focus-visible:outline-none"
                                    >
                                        {suggestion.label}
                                    </button>
                                ))}
                            </div>
                        )}
                        <form
                            onSubmit={send}
                            className="flex items-center gap-2 px-3 py-3"
                        >
                            <Input
                                value={message}
                                onChange={(event) =>
                                    setMessage(event.target.value)
                                }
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
                        <p className="px-3 pb-3 text-xs text-muted-foreground">
                            Pertanyaan disimpan tanpa identitas untuk
                            memperbaiki layanan. Jangan tulis data pribadi.
                        </p>
                    </div>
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

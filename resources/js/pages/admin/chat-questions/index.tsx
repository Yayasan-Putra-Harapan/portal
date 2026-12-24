import { Head, Link, router } from '@inertiajs/react';
import {
    Check,
    MessageCircleQuestion,
    Plus,
    ThumbsDown,
    ThumbsUp,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { index, resolve } from '@/routes/admin/chat-questions';
import { create as faqCreate } from '@/routes/admin/faqs';

type QuestionRow = {
    id: number;
    asked: number;
    question: string;
    answer: string | null;
    is_answered: boolean;
    rating: number | null;
    resolved: boolean;
    created_at: string | null;
};

type Props = {
    rows: {
        data: QuestionRow[];
        total: number;
        from: number | null;
        to: number | null;
        prev_page_url: string | null;
        next_page_url: string | null;
    };
    filter: 'review' | 'liked' | 'all';
    stats: {
        total: number;
        answered: number;
        liked: number;
        disliked: number;
        review: number;
    };
    retentionDays: number;
};

const filters: { value: Props['filter']; label: string }[] = [
    { value: 'review', label: 'Perlu ditinjau' },
    { value: 'liked', label: 'Disukai' },
    { value: 'all', label: 'Semua' },
];

const emptyMessages: Record<Props['filter'], string> = {
    review: 'Tidak ada pertanyaan yang perlu ditinjau.',
    liked: 'Belum ada jawaban yang disukai.',
    all: 'Belum ada pertanyaan pengunjung.',
};

function formatDate(value: string | null): string {
    return value
        ? new Date(value).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
          })
        : '—';
}

export default function ChatQuestionsIndex({
    rows,
    filter,
    stats,
    retentionDays,
}: Props) {
    const answeredRate =
        stats.total > 0
            ? `${Math.round((stats.answered / stats.total) * 100)}%`
            : '—';
    const summary = [
        { label: 'Perlu ditinjau', value: stats.review },
        { label: 'Pertanyaan (30 hari)', value: stats.total },
        { label: 'Terjawab (30 hari)', value: answeredRate },
        {
            label: 'Suka / tidak suka (30 hari)',
            value: `${stats.liked} / ${stats.disliked}`,
        },
    ];

    return (
        <>
            <Head title="Pertanyaan Pengunjung" />

            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
                <div className="space-y-1">
                    <h1 className="font-display text-3xl tracking-tight text-heading">
                        Pertanyaan Pengunjung
                    </h1>
                    <p className="text-sm text-subtle">
                        Pertanyaan ke chatbot, tanpa identitas pengirim. Dihapus
                        otomatis setelah {retentionDays} hari.
                    </p>
                </div>

                <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {summary.map((item) => (
                        <div
                            key={item.label}
                            className="rounded-xl border border-hairline bg-surface p-4"
                        >
                            <dt className="text-xs text-subtle">
                                {item.label}
                            </dt>
                            <dd className="mt-1 text-2xl font-medium text-heading tabular-nums">
                                {item.value}
                            </dd>
                        </div>
                    ))}
                </dl>

                <nav aria-label="Saring pertanyaan" className="flex gap-2">
                    {filters.map((item) => (
                        <Button
                            key={item.value}
                            asChild
                            size="sm"
                            variant={
                                filter === item.value ? 'default' : 'outline'
                            }
                        >
                            <Link
                                href={index.url({
                                    query: { filter: item.value },
                                })}
                                aria-current={
                                    filter === item.value ? 'page' : undefined
                                }
                            >
                                {item.label}
                            </Link>
                        </Button>
                    ))}
                </nav>

                {rows.data.length === 0 ? (
                    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-hairline bg-surface px-6 py-16 text-center">
                        <span className="flex size-12 items-center justify-center rounded-full bg-surface-muted text-primary">
                            <MessageCircleQuestion className="size-6" />
                        </span>
                        <p className="font-medium text-heading">
                            {emptyMessages[filter]}
                        </p>
                    </div>
                ) : (
                    <ul className="divide-y divide-hairline overflow-hidden rounded-xl border border-hairline bg-surface">
                        {rows.data.map((row) => (
                            <li
                                key={row.id}
                                className="flex flex-col gap-3 p-4 md:flex-row md:items-start"
                            >
                                <div className="min-w-0 flex-1 space-y-1.5">
                                    <div className="flex flex-wrap items-center gap-2 text-xs text-subtle">
                                        {!row.is_answered && (
                                            <Badge
                                                variant="outline"
                                                className="border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                                            >
                                                Tidak terjawab
                                            </Badge>
                                        )}
                                        {row.rating === 1 && (
                                            <span className="inline-flex items-center gap-1">
                                                <ThumbsUp className="size-3" />
                                                Membantu
                                            </span>
                                        )}
                                        {row.rating === -1 && (
                                            <span className="inline-flex items-center gap-1 text-destructive">
                                                <ThumbsDown className="size-3" />
                                                Tidak membantu
                                            </span>
                                        )}
                                        <span>
                                            Ditanyakan {row.asked} kali ·
                                            terakhir{' '}
                                            {formatDate(row.created_at)}
                                        </span>
                                        {row.resolved && <span>· Selesai</span>}
                                    </div>
                                    <p className="font-medium break-words text-heading">
                                        {row.question}
                                    </p>
                                    {row.is_answered && row.answer && (
                                        <details className="text-sm text-subtle">
                                            <summary className="cursor-pointer">
                                                Lihat jawaban chatbot
                                            </summary>
                                            <p className="mt-2 whitespace-pre-line">
                                                {row.answer}
                                            </p>
                                        </details>
                                    )}
                                </div>

                                {!row.resolved && (
                                    <div className="flex shrink-0 gap-2">
                                        <Button asChild size="sm">
                                            <Link
                                                href={faqCreate.url({
                                                    query: {
                                                        question_id: row.id,
                                                    },
                                                })}
                                            >
                                                <Plus className="size-3.5" />
                                                Buat FAQ
                                            </Link>
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() =>
                                                router.patch(
                                                    resolve.url(row.id),
                                                    {},
                                                    { preserveScroll: true },
                                                )
                                            }
                                        >
                                            <Check className="size-3.5" />
                                            Selesai
                                        </Button>
                                    </div>
                                )}
                            </li>
                        ))}
                    </ul>
                )}

                <div className="flex items-center justify-between text-sm text-subtle">
                    <span>
                        {rows.from ?? 0}–{rows.to ?? 0} dari {rows.total}
                    </span>
                    <div className="flex gap-2">
                        {rows.prev_page_url && (
                            <Button variant="outline" size="sm" asChild>
                                <Link href={rows.prev_page_url}>
                                    Sebelumnya
                                </Link>
                            </Button>
                        )}
                        {rows.next_page_url && (
                            <Button variant="outline" size="sm" asChild>
                                <Link href={rows.next_page_url}>
                                    Berikutnya
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

ChatQuestionsIndex.layout = {
    breadcrumbs: [{ title: 'Pertanyaan Pengunjung', href: index() }],
};

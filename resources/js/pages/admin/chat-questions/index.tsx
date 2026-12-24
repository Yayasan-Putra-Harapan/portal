import { Head, Link, router } from '@inertiajs/react';
import { Check, Plus, ThumbsDown, ThumbsUp } from 'lucide-react';
import {
    AdminPage,
    EmptyState,
    PageHeader,
    Pager,
    StatStrip,
    StatusDot,
} from '@/components/admin/kit';
import { Button } from '@/components/ui/button';
import { chipClass, formatDate, panelClass } from '@/lib/admin-ui';
import { cn } from '@/lib/utils';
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

    return (
        <>
            <Head title="Pertanyaan Pengunjung" />

            <AdminPage>
                <PageHeader
                    title="Pertanyaan Pengunjung"
                    meta={`Tanpa identitas pengirim. Dihapus otomatis setelah ${retentionDays} hari.`}
                />

                <StatStrip
                    items={[
                        { label: 'Perlu ditinjau', value: stats.review },
                        { label: 'Pertanyaan, 30 hari', value: stats.total },
                        { label: 'Terjawab, 30 hari', value: answeredRate },
                        {
                            label: 'Suka / tidak suka, 30 hari',
                            value: `${stats.liked} / ${stats.disliked}`,
                        },
                    ]}
                />

                <nav aria-label="Saring pertanyaan" className="flex gap-1.5">
                    {filters.map((item) => (
                        <Link
                            key={item.value}
                            href={index.url({ query: { filter: item.value } })}
                            aria-current={
                                filter === item.value ? 'page' : undefined
                            }
                            className={chipClass(filter === item.value)}
                        >
                            {item.label}
                        </Link>
                    ))}
                </nav>

                {rows.data.length === 0 ? (
                    <EmptyState>{emptyMessages[filter]}</EmptyState>
                ) : (
                    <ul className={cn(panelClass, 'divide-y divide-border')}>
                        {rows.data.map((row) => (
                            <li
                                key={row.id}
                                className="flex flex-col gap-2 px-4 py-2.5 md:flex-row md:items-center md:gap-4"
                            >
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-medium break-words">
                                        {row.question}
                                    </p>
                                    <div className="mt-0.5 flex flex-wrap items-center gap-x-4 gap-y-0.5 text-[13px] text-muted-foreground">
                                        {!row.is_answered && (
                                            <StatusDot tone="warning">
                                                Tidak terjawab
                                            </StatusDot>
                                        )}
                                        {row.rating === 1 && (
                                            <span className="inline-flex items-center gap-1">
                                                <ThumbsUp className="size-3.5" />
                                                Membantu
                                            </span>
                                        )}
                                        {row.rating === -1 && (
                                            <span className="inline-flex items-center gap-1 text-destructive">
                                                <ThumbsDown className="size-3.5" />
                                                Tidak membantu
                                            </span>
                                        )}
                                        <span>
                                            {row.asked} kali, terakhir{' '}
                                            {formatDate(row.created_at)}
                                        </span>
                                        {row.resolved && (
                                            <StatusDot tone="ok">
                                                Selesai
                                            </StatusDot>
                                        )}
                                    </div>
                                    {row.is_answered && row.answer && (
                                        <details className="mt-0.5 text-[13px]">
                                            <summary className="cursor-pointer text-primary">
                                                Lihat jawaban chatbot
                                            </summary>
                                            <p className="mt-1 max-w-3xl text-sm whitespace-pre-line">
                                                {row.answer}
                                            </p>
                                        </details>
                                    )}
                                </div>

                                {!row.resolved && (
                                    <div className="flex shrink-0 gap-1">
                                        <Button
                                            asChild
                                            size="sm"
                                            variant="outline"
                                        >
                                            <Link
                                                href={faqCreate.url({
                                                    query: {
                                                        question_id: row.id,
                                                    },
                                                })}
                                            >
                                                <Plus />
                                                Buat FAQ
                                            </Link>
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            onClick={() =>
                                                router.patch(
                                                    resolve.url(row.id),
                                                    {},
                                                    { preserveScroll: true },
                                                )
                                            }
                                        >
                                            <Check />
                                            Selesai
                                        </Button>
                                    </div>
                                )}
                            </li>
                        ))}
                    </ul>
                )}

                <Pager page={rows} />
            </AdminPage>
        </>
    );
}

ChatQuestionsIndex.layout = {
    breadcrumbs: [{ title: 'Pertanyaan Pengunjung', href: index() }],
};

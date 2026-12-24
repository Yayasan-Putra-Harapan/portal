import { Form, Link } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { PageHero } from '@/components/portal/page-hero';
import { EmptyState } from '@/components/portal/portal-blocks';
import { formatDate } from '@/data/portal';
import { buttonAccent, container, field } from '@/lib/portal-ui';
import { cn } from '@/lib/utils';
import { search } from '@/routes/public';

type SearchGroup = {
    label: string;
    results: {
        title: string;
        url: string;
        date: string | null;
        excerpt: string;
    }[];
};

/** Marks every searched word in a piece of plain text. */
function Highlight({ text, query }: { text: string; query: string }) {
    const words = query
        .split(/\s+/)
        .filter(Boolean)
        .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

    if (words.length === 0) {
        return text;
    }

    // With one capture group, every odd part is a matched word.
    return text
        .split(new RegExp(`(${words.join('|')})`, 'gi'))
        .map((part, index) =>
            index % 2 === 1 ? (
                <mark key={index} className="rounded bg-kunyit-muda text-nila">
                    {part}
                </mark>
            ) : (
                part
            ),
        );
}

export default function PublicSearch({
    query,
    groups,
    isSearchable,
}: {
    query: string;
    groups: SearchGroup[];
    isSearchable: boolean;
}) {
    return (
        <>
            <PageHero
                title="Cari di portal."
                lead="Berita, pengumuman, agenda, program, dan informasi setiap jenjang."
            >
                <Form
                    {...search.form()}
                    role="search"
                    options={{ preserveState: true }}
                    className="flex max-w-2xl flex-col gap-3 sm:flex-row"
                >
                    {({ processing }) => (
                        <>
                            <input
                                key={query}
                                type="search"
                                name="q"
                                defaultValue={query}
                                required
                                minLength={2}
                                maxLength={80}
                                autoFocus={query === ''}
                                aria-label="Kata yang dicari"
                                placeholder="Misalnya: tahfidz, PPDB, beasiswa"
                                className={cn(field, 'flex-1')}
                            />
                            <button
                                type="submit"
                                disabled={processing}
                                className={buttonAccent}
                            >
                                <Search className="size-4" aria-hidden="true" />
                                Cari
                            </button>
                        </>
                    )}
                </Form>
            </PageHero>

            <section
                aria-live="polite"
                className={cn(container, 'py-12 md:py-16')}
            >
                {query !== '' && groups.length === 0 && (
                    <EmptyState>
                        {isSearchable
                            ? `Tidak ada yang cocok dengan “${query}”. Coba kata yang lebih umum, atau tanyakan lewat asisten di pojok kanan bawah.`
                            : 'Tulis minimal dua huruf.'}
                    </EmptyState>
                )}

                <div className="space-y-14">
                    {groups.map((group) => (
                        <div
                            key={group.label}
                            className="grid gap-x-14 gap-y-4 border-t-2 border-nila pt-6 lg:grid-cols-[18rem_1fr]"
                        >
                            <h2 className="font-kufi text-2xl leading-tight font-bold">
                                {group.label}
                            </h2>
                            <ul>
                                {group.results.map((result) => (
                                    <li
                                        key={result.url}
                                        className="border-b border-abu last:border-b-0"
                                    >
                                        <Link
                                            href={result.url}
                                            className="group -mx-4 block rounded-lg px-4 py-5 transition-colors hover:bg-awan"
                                        >
                                            <h3 className="font-kufi text-xl leading-snug font-bold underline-offset-4 group-hover:underline">
                                                <Highlight
                                                    text={result.title}
                                                    query={query}
                                                />
                                            </h3>
                                            {result.date && (
                                                <p className="mt-1 text-[15px] font-semibold text-laut">
                                                    {formatDate(result.date)}
                                                </p>
                                            )}
                                            <p className="mt-2 max-w-3xl text-base leading-relaxed text-nila/85">
                                                <Highlight
                                                    text={result.excerpt}
                                                    query={query}
                                                />
                                            </p>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            </section>
        </>
    );
}

import { Head, Link } from '@inertiajs/react';
import { ArrowUpRight, ClipboardList, Sparkles } from 'lucide-react';
import { useRef } from 'react';
import { PageHero } from '@/components/portal/page-hero';
import { useReveal } from '@/lib/gsap';
import { show as surveyShow } from '@/actions/App/Http/Controllers/Public/SurveyController';

type Survey = {
    id: number;
    title: string;
    description: string | null;
    questions: number;
};

function estimateMinutes(questions: number): string {
    const minutes = Math.max(1, Math.ceil((questions * 20) / 60));

    return `±${minutes} menit`;
}

export default function PublicSurveyIndex({ surveys }: { surveys: Survey[] }) {
    const scope = useRef<HTMLDivElement>(null);

    useReveal(scope);

    return (
        <div ref={scope}>
            <Head title="Survei">
                <meta
                    name="description"
                    content="Survei kepuasan layanan Yayasan Putra Harapan Purwokerto."
                />
            </Head>

            <PageHero
                title="Survei layanan."
                lead="Suara Anda membantu yayasan memperbaiki layanan. Pilih survei yang tersedia, isi dengan jujur, dan bantu kami tumbuh."
            >
                {surveys.length > 0 && (
                    <span className="inline-flex items-center gap-2 rounded-full border border-line bg-paper/70 px-3.5 py-1.5 text-xs font-medium text-ink/70">
                        <Sparkles className="size-3.5 text-forest" />
                        {surveys.length} survei sedang aktif
                    </span>
                )}
            </PageHero>

            <section className="mx-auto max-w-5xl px-5 py-16 md:py-24">
                {surveys.length === 0 ? (
                    <div className="rounded-[1.75rem] border border-dashed border-line bg-paper px-6 py-20 text-center">
                        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-sand text-forest">
                            <ClipboardList className="size-7" />
                        </span>
                        <p className="mt-5 font-display text-2xl text-ink">
                            Belum ada survei aktif
                        </p>
                        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-ink/60">
                            Saat ini tidak ada survei yang dibuka. Silakan
                            kembali lagi nanti atau sampaikan masukan melalui
                            halaman kritik & saran.
                        </p>
                    </div>
                ) : (
                    <ul className="grid gap-5 sm:grid-cols-2">
                        {surveys.map((survey, index) => (
                            <li key={survey.id} data-reveal>
                                <Link
                                    href={surveyShow.url({ id: survey.id })}
                                    className="group relative flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-line bg-bone p-7 transition-all hover:-translate-y-0.5 hover:border-forest hover:shadow-[0_28px_60px_-40px_rgba(11,58,107,0.55)]"
                                >
                                    <span
                                        aria-hidden="true"
                                        className="pointer-events-none absolute -top-8 -right-4 font-display text-[6rem] leading-none text-ink/[0.04] select-none"
                                    >
                                        {String(index + 1).padStart(2, '0')}
                                    </span>

                                    <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-moss/10 px-2.5 py-1 text-xs font-medium text-forest-deep">
                                        Aktif
                                    </span>

                                    <h2 className="mt-4 font-display text-2xl leading-tight tracking-tight text-ink">
                                        {survey.title}
                                    </h2>

                                    {survey.description && (
                                        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink/60">
                                            {survey.description}
                                        </p>
                                    )}

                                    <div className="mt-auto flex items-center justify-between gap-4 pt-6">
                                        <div className="flex items-center gap-3 text-xs text-ink/50">
                                            <span className="inline-flex items-center gap-1.5">
                                                <ClipboardList className="size-3.5" />
                                                {survey.questions} pertanyaan
                                            </span>
                                            <span aria-hidden="true">·</span>
                                            <span>
                                                {estimateMinutes(
                                                    survey.questions,
                                                )}
                                            </span>
                                        </div>
                                        <span className="flex size-9 items-center justify-center rounded-full border border-line text-forest transition-colors group-hover:border-forest group-hover:bg-forest group-hover:text-bone">
                                            <ArrowUpRight className="size-4" />
                                        </span>
                                    </div>
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </div>
    );
}

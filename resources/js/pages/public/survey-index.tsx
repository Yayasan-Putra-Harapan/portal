import { Head, Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { useRef } from 'react';
import { PageHero } from '@/components/portal/page-hero';
import { MoreLink, EmptyState } from '@/components/portal/portal-blocks';
import { newsTone } from '@/components/portal/news-card';
import { useReveal } from '@/lib/gsap';
import { container } from '@/lib/portal-ui';
import { cn } from '@/lib/utils';
import { show as feedbackShow } from '@/routes/public/feedback';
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
                    <p className="text-lg font-semibold">
                        {surveys.length} survei sedang aktif
                    </p>
                )}
            </PageHero>

            <section className={cn(container, 'py-12 md:py-20')}>
                {surveys.length === 0 ? (
                    <EmptyState>
                        <h2 className="font-kufi text-xl font-bold">
                            Belum ada survei aktif
                        </h2>
                        <p className="mt-2">
                            Saat ini tidak ada survei yang dibuka. Silakan
                            kembali lagi nanti atau sampaikan masukan Anda.
                        </p>
                        <div className="mt-3">
                            <MoreLink href={feedbackShow()}>
                                Kirim kritik &amp; saran
                            </MoreLink>
                        </div>
                    </EmptyState>
                ) : (
                    <ul className="grid gap-4 md:grid-cols-2">
                        {surveys.map((survey, index) => (
                            <li key={survey.id} data-reveal>
                                <Link
                                    href={surveyShow.url({ id: survey.id })}
                                    className={cn(
                                        'group relative isolate flex h-full min-h-[18rem] flex-col overflow-hidden rounded-2xl p-7 md:p-9',
                                        newsTone(index),
                                    )}
                                >
                                    <span
                                        aria-hidden="true"
                                        className="khatam absolute -top-16 -right-16 -z-10 size-56 bg-current opacity-10"
                                    />
                                    <p className="text-base">
                                        {survey.questions} pertanyaan,{' '}
                                        {estimateMinutes(survey.questions)}
                                    </p>
                                    <h2 className="mt-auto pt-10 font-kufi text-2xl leading-tight font-bold md:text-3xl">
                                        {survey.title}
                                    </h2>
                                    {survey.description && (
                                        <p className="mt-3 line-clamp-3 text-base leading-relaxed">
                                            {survey.description}
                                        </p>
                                    )}
                                    <span className="mt-6 inline-flex items-center gap-2 text-base font-semibold underline-offset-4 group-hover:underline">
                                        Isi survei
                                        <ArrowRight
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </div>
    );
}

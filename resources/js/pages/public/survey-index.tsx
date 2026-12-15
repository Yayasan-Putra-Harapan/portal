import { Head, Link } from '@inertiajs/react';
import { ArrowRight, ClipboardList } from 'lucide-react';
import { useRef } from 'react';
import { PageHero } from '@/components/portal/page-hero';
import { useReveal } from '@/lib/gsap';
import { show as surveyShow } from '@/actions/App/Http/Controllers/Public/SurveyController';

type Survey = {
    id: number;
    title: string;
    questions: number;
};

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
                lead="Suara Anda membantu yayasan memperbaiki layanan. Isi survei yang tersedia di bawah ini."
            />

            <section className="mx-auto max-w-3xl px-5 py-16 md:py-24">
                {surveys.length === 0 ? (
                    <div className="rounded-[2rem] border border-line bg-paper px-6 py-16 text-center">
                        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-sand text-forest">
                            <ClipboardList className="size-6" />
                        </span>
                        <p className="mt-4 text-base font-medium text-ink">
                            Belum ada survei aktif saat ini.
                        </p>
                        <p className="mt-1 text-sm text-ink/60">
                            Silakan kembali lagi nanti.
                        </p>
                    </div>
                ) : (
                    <ul className="space-y-4">
                        {surveys.map((survey) => (
                            <li key={survey.id} data-reveal>
                                <Link
                                    href={surveyShow.url({ id: survey.id })}
                                    className="group flex items-center justify-between gap-4 rounded-2xl border border-line bg-paper px-6 py-5 transition-colors hover:border-forest"
                                >
                                    <div>
                                        <h2 className="font-display text-xl leading-tight tracking-tight">
                                            {survey.title}
                                        </h2>
                                        <p className="mt-1 text-sm text-ink/55">
                                            {survey.questions} pertanyaan
                                        </p>
                                    </div>
                                    <ArrowRight className="size-5 text-forest transition-transform group-hover:translate-x-1" />
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </div>
    );
}

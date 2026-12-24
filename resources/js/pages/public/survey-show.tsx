import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, Send } from 'lucide-react';
import { useRef } from 'react';
import { PageHero } from '@/components/portal/page-hero';
import { useReveal } from '@/lib/gsap';
import {
    buttonDark,
    chip,
    field,
    fieldError,
    fieldLabel,
} from '@/lib/portal-ui';
import { cn } from '@/lib/utils';
import {
    index as surveyIndex,
    submit as surveySubmit,
} from '@/actions/App/Http/Controllers/Public/SurveyController';

type Question = {
    key: string;
    label: string;
    type: string;
};

type Survey = {
    id: number;
    title: string;
    description: string | null;
    questions: Question[];
};

const ratingLabels = [
    'Sangat tidak puas',
    'Tidak puas',
    'Cukup',
    'Puas',
    'Sangat puas',
];

export default function PublicSurveyShow({ survey }: { survey: Survey }) {
    const scope = useRef<HTMLDivElement>(null);

    useReveal(scope);

    const { data, setData, post, processing, errors, reset } = useForm({
        nama_responden: '',
        peran_responden: '',
        kontak_responden: '',
        jawaban: {} as Record<string, string | number>,
    });

    const setAnswer = (key: string, value: string | number) => {
        setData('jawaban', { ...data.jawaban, [key]: value });
    };

    const submit = (event: React.FormEvent) => {
        event.preventDefault();

        post(surveySubmit.url({ id: survey.id }), {
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    };

    const total = survey.questions.length;
    const answered = survey.questions.filter((question) => {
        const value = data.jawaban[question.key];

        return value !== undefined && value !== '';
    }).length;
    const progress = total === 0 ? 0 : Math.round((answered / total) * 100);

    return (
        <div ref={scope}>
            <Head title={survey.title} />

            <PageHero
                title={survey.title}
                lead={
                    survey.description ??
                    'Isi survei berikut dengan jujur. Jawaban Anda membantu kami memperbaiki layanan.'
                }
            />

            <section className="mx-auto max-w-4xl px-5 py-12 md:py-16">
                <Link
                    href={surveyIndex.url()}
                    className="inline-flex items-center gap-2 text-base font-semibold underline-offset-4 hover:underline"
                >
                    <ArrowLeft className="size-4" />
                    Semua survei
                </Link>

                <div className="mt-6 flex items-center gap-4 rounded-2xl bg-awan px-6 py-5">
                    <div className="flex-1">
                        <div className="flex items-center justify-between text-base">
                            <span>Kemajuan pengisian</span>
                            <span className="font-semibold tabular-nums">
                                {answered}/{total} pertanyaan
                            </span>
                        </div>
                        <div className="mt-3 h-3 overflow-hidden rounded-full bg-abu">
                            <div
                                className="h-full rounded-full bg-laut transition-[width] duration-300 motion-reduce:transition-none"
                                style={{ width: `${progress}%` }}
                            />
                        </div>
                    </div>
                    {answered === total && total > 0 && (
                        <CheckCircle2 className="size-7 shrink-0 text-laut" />
                    )}
                </div>

                <form onSubmit={submit} className="mt-8 space-y-6">
                    <div className="rounded-2xl border-2 border-abu p-6 md:p-8">
                        <h2 className="font-kufi text-xl font-bold">
                            Identitas responden
                        </h2>

                        <div className="mt-4 grid gap-5 sm:grid-cols-2">
                            <label className="space-y-2">
                                <span className={fieldLabel}>
                                    Nama lengkap
                                    <span className="text-delima">*</span>
                                </span>
                                <input
                                    value={data.nama_responden}
                                    onChange={(event) =>
                                        setData(
                                            'nama_responden',
                                            event.target.value,
                                        )
                                    }
                                    className={field}
                                    placeholder="Nama Anda"
                                    autoComplete="name"
                                />
                                {errors.nama_responden && (
                                    <span className={fieldError}>
                                        {errors.nama_responden}
                                    </span>
                                )}
                            </label>

                            <label className="space-y-2">
                                <span className={fieldLabel}>Peran</span>
                                <input
                                    value={data.peran_responden}
                                    onChange={(event) =>
                                        setData(
                                            'peran_responden',
                                            event.target.value,
                                        )
                                    }
                                    className={field}
                                    placeholder="Wali murid, alumni, masyarakat…"
                                />
                            </label>
                        </div>

                        <label className="mt-5 block space-y-2">
                            <span className={fieldLabel}>
                                Kontak (opsional)
                            </span>
                            <input
                                value={data.kontak_responden}
                                onChange={(event) =>
                                    setData(
                                        'kontak_responden',
                                        event.target.value,
                                    )
                                }
                                className={field}
                                placeholder="Telepon atau email"
                            />
                        </label>
                    </div>

                    {survey.questions.map((question, index) => {
                        const isRating = question.type.includes('rating');
                        const value = data.jawaban[question.key];
                        const errorKey =
                            `jawaban.${question.key}` as keyof typeof errors;

                        return (
                            <fieldset
                                key={question.key}
                                className="rounded-2xl border-2 border-abu p-6 md:p-8"
                            >
                                <legend className="float-left flex w-full items-start gap-4">
                                    <span className="khatam grid size-11 shrink-0 place-items-center bg-nila font-kufi text-[15px] font-bold text-white">
                                        {index + 1}
                                    </span>
                                    <span className="pt-2 text-lg leading-snug font-semibold">
                                        {question.label}
                                    </span>
                                </legend>

                                {isRating ? (
                                    <div className="clear-both pt-5">
                                        <div className="grid grid-cols-5 gap-2">
                                            {ratingLabels.map(
                                                (label, position) => {
                                                    const score = position + 1;
                                                    const active =
                                                        Number(value) === score;

                                                    return (
                                                        <button
                                                            type="button"
                                                            key={score}
                                                            onClick={() =>
                                                                setAnswer(
                                                                    question.key,
                                                                    score,
                                                                )
                                                            }
                                                            aria-pressed={
                                                                active
                                                            }
                                                            className={cn(
                                                                chip(active),
                                                                'flex flex-col items-center gap-1.5 px-1 py-3.5 text-center',
                                                            )}
                                                        >
                                                            <span className="font-kufi text-xl leading-none font-bold">
                                                                {score}
                                                            </span>
                                                            <span className="hidden text-sm leading-tight font-medium sm:block">
                                                                {label}
                                                            </span>
                                                        </button>
                                                    );
                                                },
                                            )}
                                        </div>
                                        <p className="mt-3 text-[15px] sm:hidden">
                                            1 = sangat tidak puas, 5 = sangat
                                            puas
                                        </p>
                                    </div>
                                ) : (
                                    <textarea
                                        value={(value as string) ?? ''}
                                        onChange={(event) =>
                                            setAnswer(
                                                question.key,
                                                event.target.value,
                                            )
                                        }
                                        rows={3}
                                        maxLength={1000}
                                        className={`${field} clear-both mt-5 resize-y leading-relaxed`}
                                        placeholder="Tulis jawaban Anda"
                                    />
                                )}

                                {errors[errorKey] && (
                                    <span className={cn(fieldError, 'mt-2')}>
                                        {errors[errorKey]}
                                    </span>
                                )}
                            </fieldset>
                        );
                    })}

                    {errors.jawaban && (
                        <span className={fieldError}>{errors.jawaban}</span>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-awan px-6 py-6">
                        <p className="text-base">
                            Pastikan semua jawaban sudah sesuai sebelum dikirim.
                        </p>
                        <button
                            type="submit"
                            disabled={processing}
                            className={buttonDark}
                        >
                            <Send className="size-4" />
                            {processing ? 'Mengirim…' : 'Kirim jawaban'}
                        </button>
                    </div>
                </form>
            </section>
        </div>
    );
}

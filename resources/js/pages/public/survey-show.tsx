import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, Send } from 'lucide-react';
import { useRef } from 'react';
import { PageHero } from '@/components/portal/page-hero';
import { useReveal } from '@/lib/gsap';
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

const fieldBase =
    'w-full rounded-xl border border-line bg-paper px-4 py-3 text-[0.95rem] text-ink transition-all outline-none placeholder:text-ink/35 focus:border-forest focus:ring-[3px] focus:ring-forest/15';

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

            <section className="mx-auto max-w-4xl px-5 py-14 md:py-20">
                <Link
                    href={surveyIndex.url()}
                    className="inline-flex items-center gap-1.5 text-sm text-ink/60 transition-colors hover:text-ink"
                >
                    <ArrowLeft className="size-4" />
                    Semua survei
                </Link>

                <div className="mt-6 flex items-center gap-4 rounded-2xl border border-line bg-paper px-5 py-4">
                    <div className="flex-1">
                        <div className="flex items-center justify-between text-xs text-ink/55">
                            <span>Kemajuan pengisian</span>
                            <span className="font-medium text-forest-deep tabular-nums">
                                {answered}/{total} pertanyaan
                            </span>
                        </div>
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-sand">
                            <div
                                className="h-full rounded-full bg-forest transition-all duration-300"
                                style={{ width: `${progress}%` }}
                            />
                        </div>
                    </div>
                    {answered === total && total > 0 && (
                        <CheckCircle2 className="size-6 shrink-0 text-moss" />
                    )}
                </div>

                <form onSubmit={submit} className="mt-8 space-y-6">
                    <div className="rounded-[1.5rem] border border-line bg-bone p-6 md:p-8">
                        <p className="text-xs font-semibold tracking-[0.18em] text-ink/40 uppercase">
                            Identitas responden
                        </p>

                        <div className="mt-4 grid gap-5 sm:grid-cols-2">
                            <label className="space-y-2">
                                <span className="flex items-center gap-1 text-sm font-medium text-ink">
                                    Nama lengkap
                                    <span className="text-moss">*</span>
                                </span>
                                <input
                                    value={data.nama_responden}
                                    onChange={(event) =>
                                        setData(
                                            'nama_responden',
                                            event.target.value,
                                        )
                                    }
                                    className={fieldBase}
                                    placeholder="Nama Anda"
                                    autoComplete="name"
                                />
                                {errors.nama_responden && (
                                    <span className="text-sm text-red-600">
                                        {errors.nama_responden}
                                    </span>
                                )}
                            </label>

                            <label className="space-y-2">
                                <span className="text-sm font-medium text-ink">
                                    Peran
                                </span>
                                <input
                                    value={data.peran_responden}
                                    onChange={(event) =>
                                        setData(
                                            'peran_responden',
                                            event.target.value,
                                        )
                                    }
                                    className={fieldBase}
                                    placeholder="Wali murid, alumni, masyarakat…"
                                />
                            </label>
                        </div>

                        <label className="mt-5 block space-y-2">
                            <span className="text-sm font-medium text-ink">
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
                                className={fieldBase}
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
                                className="rounded-[1.5rem] border border-line bg-bone p-6 md:p-8"
                            >
                                <legend className="flex w-full items-start gap-3">
                                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sand font-display text-sm text-forest-deep">
                                        {index + 1}
                                    </span>
                                    <span className="pt-1 text-base leading-snug font-medium text-ink">
                                        {question.label}
                                    </span>
                                </legend>

                                {isRating ? (
                                    <div className="mt-5">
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
                                                            className={
                                                                'flex flex-col items-center gap-1 rounded-xl border px-1 py-3 text-center transition-all ' +
                                                                (active
                                                                    ? 'border-forest bg-forest text-bone shadow-sm'
                                                                    : 'border-line bg-paper text-ink/70 hover:border-forest hover:text-forest-deep')
                                                            }
                                                        >
                                                            <span className="font-display text-lg leading-none">
                                                                {score}
                                                            </span>
                                                            <span className="hidden text-[0.65rem] leading-tight sm:block">
                                                                {label}
                                                            </span>
                                                        </button>
                                                    );
                                                },
                                            )}
                                        </div>
                                        <p className="mt-2 text-xs text-ink/45 sm:hidden">
                                            1 = sangat tidak puas · 5 = sangat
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
                                        className={`${fieldBase} mt-5 resize-y leading-relaxed`}
                                        placeholder="Tulis jawaban Anda"
                                    />
                                )}

                                {errors[errorKey] && (
                                    <span className="mt-2 block text-sm text-red-600">
                                        {errors[errorKey]}
                                    </span>
                                )}
                            </fieldset>
                        );
                    })}

                    {errors.jawaban && (
                        <span className="block text-sm text-red-600">
                            {errors.jawaban}
                        </span>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-[1.5rem] border border-line bg-sand/40 px-6 py-5">
                        <p className="text-sm text-ink/60">
                            Pastikan semua jawaban sudah sesuai sebelum dikirim.
                        </p>
                        <button
                            type="submit"
                            disabled={processing}
                            className="inline-flex items-center gap-2 rounded-full bg-forest px-6 py-3 text-sm font-medium text-bone transition-colors hover:bg-forest-deep disabled:opacity-60"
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

import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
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

    const fieldClass =
        'w-full rounded-xl border border-line bg-paper px-4 py-3 text-ink transition-colors outline-none focus:border-forest';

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

            <section className="mx-auto max-w-3xl px-5 py-16 md:py-24">
                <Link
                    href={surveyIndex.url()}
                    className="mb-8 inline-flex items-center gap-1.5 text-sm text-ink/60 transition-colors hover:text-ink"
                >
                    <ArrowLeft className="size-4" />
                    Semua survei
                </Link>

                <form onSubmit={submit} className="space-y-8">
                    <div className="grid gap-6 sm:grid-cols-2">
                        <label className="space-y-2">
                            <span className="text-sm font-medium text-ink">
                                Nama lengkap
                            </span>
                            <input
                                value={data.nama_responden}
                                onChange={(event) =>
                                    setData(
                                        'nama_responden',
                                        event.target.value,
                                    )
                                }
                                className={fieldClass}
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
                                className={fieldClass}
                                placeholder="Wali murid, alumni, masyarakat…"
                            />
                        </label>
                    </div>

                    <label className="space-y-2">
                        <span className="text-sm font-medium text-ink">
                            Kontak (opsional)
                        </span>
                        <input
                            value={data.kontak_responden}
                            onChange={(event) =>
                                setData('kontak_responden', event.target.value)
                            }
                            className={fieldClass}
                            placeholder="Telepon atau email"
                        />
                    </label>

                    <div className="space-y-6">
                        {survey.questions.map((question, index) => {
                            const isRating = question.type.includes('rating');

                            return (
                                <fieldset
                                    key={question.key}
                                    className="space-y-3 border-t border-line pt-6"
                                >
                                    <legend className="text-base font-medium text-ink">
                                        {index + 1}. {question.label}
                                    </legend>

                                    {isRating ? (
                                        <div className="flex flex-wrap gap-2">
                                            {[1, 2, 3, 4, 5].map((score) => {
                                                const active =
                                                    Number(
                                                        data.jawaban[
                                                            question.key
                                                        ],
                                                    ) === score;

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
                                                        className={
                                                            'size-11 rounded-xl border text-sm font-medium transition-colors ' +
                                                            (active
                                                                ? 'border-forest bg-forest text-bone'
                                                                : 'border-line bg-paper text-ink hover:border-forest')
                                                        }
                                                    >
                                                        {score}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <textarea
                                            value={
                                                (data.jawaban[
                                                    question.key
                                                ] as string) ?? ''
                                            }
                                            onChange={(event) =>
                                                setAnswer(
                                                    question.key,
                                                    event.target.value,
                                                )
                                            }
                                            rows={3}
                                            className={fieldClass}
                                            placeholder="Tulis jawaban Anda"
                                        />
                                    )}

                                    {errors[
                                        `jawaban.${question.key}` as keyof typeof errors
                                    ] && (
                                        <span className="text-sm text-red-600">
                                            {
                                                errors[
                                                    `jawaban.${question.key}` as keyof typeof errors
                                                ]
                                            }
                                        </span>
                                    )}
                                </fieldset>
                            );
                        })}
                    </div>

                    {errors.jawaban && (
                        <span className="block text-sm text-red-600">
                            {errors.jawaban}
                        </span>
                    )}

                    <button
                        type="submit"
                        disabled={processing}
                        className="inline-flex items-center justify-center rounded-xl bg-forest px-6 py-3 text-sm font-medium text-bone transition-colors hover:bg-forest-deep disabled:opacity-60"
                    >
                        {processing ? 'Mengirim…' : 'Kirim jawaban'}
                    </button>
                </form>
            </section>
        </div>
    );
}

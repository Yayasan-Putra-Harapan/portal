import { Head, useForm } from '@inertiajs/react';
import {
    CheckCircle2,
    Clock3,
    DoorOpen,
    MessagesSquare,
    Send,
    ShieldCheck,
    Sparkles,
} from 'lucide-react';
import { useRef } from 'react';
import { PageHero } from '@/components/portal/page-hero';
import type { UnitOption } from '@/components/portal/unit-filter';
import { yayasan } from '@/data/portal';
import { useReveal } from '@/lib/gsap';
import { store } from '@/routes/public/feedback';

type Props = {
    units: UnitOption[];
    jenis: string[];
};

const trustBadges = [
    { icon: ShieldCheck, label: 'Diteruskan ke tim Humas' },
    { icon: Clock3, label: 'Hanya butuh ±2 menit' },
    { icon: MessagesSquare, label: 'Kontak opsional' },
];

const steps = [
    {
        title: 'Masukan diterima',
        body: 'Tercatat otomatis sebagai interaksi di Modul Humas yayasan.',
    },
    {
        title: 'Diteruskan ke unit',
        body: 'Bila Anda memilih unit, masukan diteruskan ke Humas unit terkait.',
    },
    {
        title: 'Ditindaklanjuti',
        body: 'Tim Humas meninjau dan menindaklanjuti sesuai kebutuhan.',
    },
];

const fieldBase =
    'w-full rounded-xl border border-line bg-paper px-4 py-3 text-[0.95rem] text-ink transition-all outline-none placeholder:text-ink/35 focus:border-forest focus:ring-[3px] focus:ring-forest/15';

export default function PublicFeedback({ units, jenis }: Props) {
    const scope = useRef<HTMLDivElement>(null);

    useReveal(scope);

    const { data, setData, post, processing, errors, reset } = useForm({
        nama_pengirim: '',
        kontak_pengirim: '',
        unit_id: '',
        jenis_masukan: 'Saran',
        judul_masukan: '',
        isi_masukan: '',
    });

    const submit = (event: React.FormEvent) => {
        event.preventDefault();

        post(store.url(), {
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    };

    return (
        <div ref={scope}>
            <Head title="Kritik & Saran">
                <meta
                    name="description"
                    content="Kirim kritik, saran, keluhan, atau pertanyaan untuk Yayasan Putra Harapan Purwokerto."
                />
            </Head>

            <PageHero
                title="Suara Anda membangun yayasan."
                lead="Sampaikan kritik, saran, keluhan, atau pertanyaan. Masukan Anda diteruskan langsung ke tim Humas yayasan agar dapat ditindaklanjuti."
            >
                <ul className="flex flex-wrap gap-2.5">
                    {trustBadges.map((badge) => (
                        <li
                            key={badge.label}
                            className="inline-flex items-center gap-2 rounded-full border border-line bg-paper/70 px-3.5 py-1.5 text-xs font-medium text-ink/70"
                        >
                            <badge.icon className="size-3.5 text-forest" />
                            {badge.label}
                        </li>
                    ))}
                </ul>
            </PageHero>

            <section className="mx-auto max-w-6xl px-5 py-16 md:py-24">
                <div className="grid gap-10 lg:grid-cols-[0.72fr_1fr] lg:gap-14">
                    <aside
                        data-reveal
                        className="lg:sticky lg:top-28 lg:self-start"
                    >
                        <p className="text-xs font-semibold tracking-[0.18em] text-ink/40 uppercase">
                            Setelah Anda mengirim
                        </p>
                        <ol className="mt-5 space-y-6">
                            {steps.map((step, index) => (
                                <li key={step.title} className="flex gap-4">
                                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-line bg-bone font-display text-sm text-forest">
                                        {index + 1}
                                    </span>
                                    <div>
                                        <p className="font-medium text-ink">
                                            {step.title}
                                        </p>
                                        <p className="mt-1 text-sm leading-relaxed text-ink/60">
                                            {step.body}
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ol>

                        <div className="mt-8 rounded-2xl border border-line bg-sand/50 p-5">
                            <p className="flex items-center gap-2 text-sm font-medium text-forest-deep">
                                <Sparkles className="size-4" />
                                Butuh jawaban cepat?
                            </p>
                            <p className="mt-2 text-sm leading-relaxed text-ink/65">
                                Untuk pertanyaan umum, Anda juga dapat memakai
                                asisten virtual di kanan bawah atau menghubungi
                                kantor yayasan.
                            </p>
                            <div className="mt-4 space-y-1.5 text-sm text-ink/70">
                                <a
                                    href={`tel:${yayasan.phone.replace(/\D/g, '')}`}
                                    className="block transition-colors hover:text-forest"
                                >
                                    {yayasan.phone}
                                </a>
                                <a
                                    href={`mailto:${yayasan.email}`}
                                    className="block break-all transition-colors hover:text-forest"
                                >
                                    {yayasan.email}
                                </a>
                            </div>
                        </div>
                    </aside>

                    <form
                        data-reveal
                        onSubmit={submit}
                        className="rounded-[1.75rem] border border-line bg-bone p-6 shadow-[0_24px_60px_-40px_rgba(11,58,107,0.5)] md:p-9"
                    >
                        <div className="grid gap-5 sm:grid-cols-2">
                            <label className="space-y-2">
                                <span className="flex items-center gap-1 text-sm font-medium text-ink">
                                    Nama lengkap
                                    <span className="text-moss">*</span>
                                </span>
                                <input
                                    value={data.nama_pengirim}
                                    onChange={(event) =>
                                        setData(
                                            'nama_pengirim',
                                            event.target.value,
                                        )
                                    }
                                    className={fieldBase}
                                    placeholder="Nama Anda"
                                    autoComplete="name"
                                />
                                {errors.nama_pengirim && (
                                    <span className="text-sm text-red-600">
                                        {errors.nama_pengirim}
                                    </span>
                                )}
                            </label>

                            <label className="space-y-2">
                                <span className="text-sm font-medium text-ink">
                                    Kontak (opsional)
                                </span>
                                <input
                                    value={data.kontak_pengirim}
                                    onChange={(event) =>
                                        setData(
                                            'kontak_pengirim',
                                            event.target.value,
                                        )
                                    }
                                    className={fieldBase}
                                    placeholder="Telepon atau email"
                                    autoComplete="tel"
                                />
                                {errors.kontak_pengirim && (
                                    <span className="text-sm text-red-600">
                                        {errors.kontak_pengirim}
                                    </span>
                                )}
                            </label>
                        </div>

                        <div className="mt-5 space-y-2">
                            <span className="flex items-center gap-1 text-sm font-medium text-ink">
                                Jenis masukan
                                <span className="text-moss">*</span>
                            </span>
                            <div className="flex flex-wrap gap-2">
                                {jenis.map((item) => {
                                    const active = data.jenis_masukan === item;

                                    return (
                                        <button
                                            key={item}
                                            type="button"
                                            onClick={() =>
                                                setData('jenis_masukan', item)
                                            }
                                            aria-pressed={active}
                                            className={
                                                'rounded-full border px-4 py-2 text-sm font-medium transition-all ' +
                                                (active
                                                    ? 'border-forest bg-forest text-bone shadow-sm'
                                                    : 'border-line bg-paper text-ink/70 hover:border-forest hover:text-forest-deep')
                                            }
                                        >
                                            {item}
                                        </button>
                                    );
                                })}
                            </div>
                            {errors.jenis_masukan && (
                                <span className="text-sm text-red-600">
                                    {errors.jenis_masukan}
                                </span>
                            )}
                        </div>

                        <label className="mt-5 block space-y-2">
                            <span className="text-sm font-medium text-ink">
                                Unit tujuan
                            </span>
                            <div className="relative">
                                <DoorOpen className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink/35" />
                                <select
                                    value={data.unit_id}
                                    onChange={(event) =>
                                        setData('unit_id', event.target.value)
                                    }
                                    className={`${fieldBase} appearance-none pl-10`}
                                >
                                    <option value="">Yayasan (umum)</option>
                                    {units.map((unit) => (
                                        <option key={unit.id} value={unit.id}>
                                            {unit.nama}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            {errors.unit_id && (
                                <span className="text-sm text-red-600">
                                    {errors.unit_id}
                                </span>
                            )}
                        </label>

                        <label className="mt-5 block space-y-2">
                            <span className="flex items-center gap-1 text-sm font-medium text-ink">
                                Judul
                                <span className="text-moss">*</span>
                            </span>
                            <input
                                value={data.judul_masukan}
                                onChange={(event) =>
                                    setData('judul_masukan', event.target.value)
                                }
                                className={fieldBase}
                                placeholder="Ringkasan singkat masukan"
                            />
                            {errors.judul_masukan && (
                                <span className="text-sm text-red-600">
                                    {errors.judul_masukan}
                                </span>
                            )}
                        </label>

                        <label className="mt-5 block space-y-2">
                            <span className="flex items-center justify-between">
                                <span className="flex items-center gap-1 text-sm font-medium text-ink">
                                    Isi masukan
                                    <span className="text-moss">*</span>
                                </span>
                                <span className="text-xs text-ink/40 tabular-nums">
                                    {data.isi_masukan.length}/2000
                                </span>
                            </span>
                            <textarea
                                value={data.isi_masukan}
                                onChange={(event) =>
                                    setData('isi_masukan', event.target.value)
                                }
                                rows={6}
                                maxLength={2000}
                                className={`${fieldBase} resize-y leading-relaxed`}
                                placeholder="Tuliskan masukan Anda secara rinci"
                            />
                            {errors.isi_masukan && (
                                <span className="text-sm text-red-600">
                                    {errors.isi_masukan}
                                </span>
                            )}
                        </label>

                        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
                            <p className="flex items-center gap-1.5 text-xs text-ink/50">
                                <CheckCircle2 className="size-3.5 text-moss" />
                                Data Anda hanya dipakai untuk menindaklanjuti
                                masukan.
                            </p>
                            <button
                                type="submit"
                                disabled={processing}
                                className="inline-flex items-center gap-2 rounded-full bg-forest px-6 py-3 text-sm font-medium text-bone transition-colors hover:bg-forest-deep disabled:opacity-60"
                            >
                                <Send className="size-4" />
                                {processing ? 'Mengirim…' : 'Kirim masukan'}
                            </button>
                        </div>
                    </form>
                </div>
            </section>
        </div>
    );
}

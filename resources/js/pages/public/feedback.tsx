import { Head, useForm, usePage } from '@inertiajs/react';
import {
    CheckCircle2,
    Clock3,
    DoorOpen,
    MessagesSquare,
    Send,
    ShieldCheck,
} from 'lucide-react';
import { useRef } from 'react';
import { PageHero } from '@/components/portal/page-hero';
import type { UnitOption } from '@/components/portal/unit-filter';
import { useReveal } from '@/lib/gsap';
import {
    buttonDark,
    chip,
    container,
    field,
    fieldError,
    fieldLabel,
} from '@/lib/portal-ui';
import { cn } from '@/lib/utils';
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

const tips = [
    'Sebutkan unit atau kegiatan yang Anda maksud',
    'Tuliskan waktu atau kejadian bila relevan',
    'Sampaikan dengan ringkas, jelas, dan sopan',
];

export default function PublicFeedback({ units, jenis }: Props) {
    const { contact } = usePage().props;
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
                <ul className="flex flex-wrap gap-x-7 gap-y-3">
                    {trustBadges.map((badge) => (
                        <li
                            key={badge.label}
                            className="inline-flex items-center gap-2 text-base font-semibold"
                        >
                            <badge.icon className="size-5" aria-hidden="true" />
                            {badge.label}
                        </li>
                    ))}
                </ul>
            </PageHero>

            <section className={cn(container, 'py-16 md:py-24')}>
                <div className="grid gap-10 lg:grid-cols-[0.75fr_1fr] lg:gap-20">
                    <aside
                        data-reveal
                        className="lg:sticky lg:top-28 lg:self-start"
                    >
                        <h2 className="font-kufi text-3xl leading-[1.12] font-bold tracking-tight md:text-[2.6rem]">
                            Setiap masukan berarti bagi kami.
                        </h2>
                        <p className="mt-5 text-lg leading-relaxed text-nila/85">
                            Kritik, saran, keluhan, maupun pertanyaan membantu
                            kami menjaga mutu layanan pendidikan. Silakan
                            sampaikan dengan bahasa yang jelas dan sopan.
                        </p>

                        <ul className="mt-6 space-y-3">
                            {tips.map((tip) => (
                                <li
                                    key={tip}
                                    className="flex items-start gap-3 text-base"
                                >
                                    <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-laut" />
                                    {tip}
                                </li>
                            ))}
                        </ul>

                        <div className="mt-8 rounded-2xl bg-awan p-6">
                            <p className="font-kufi text-lg font-bold">
                                Butuh jawaban cepat?
                            </p>
                            <p className="mt-2 text-base leading-relaxed">
                                Untuk pertanyaan umum, Anda juga dapat memakai
                                asisten virtual di kanan bawah atau menghubungi
                                kantor yayasan.
                            </p>
                            <div className="mt-4 space-y-1.5 text-base font-semibold">
                                <a
                                    href={`tel:${contact.phone.replace(/\D/g, '')}`}
                                    className="block underline-offset-4 hover:underline"
                                >
                                    {contact.phone}
                                </a>
                                <a
                                    href={`mailto:${contact.email}`}
                                    className="block break-all underline-offset-4 hover:underline"
                                >
                                    {contact.email}
                                </a>
                            </div>
                        </div>
                    </aside>

                    <form
                        data-reveal
                        onSubmit={submit}
                        className="rounded-3xl border-2 border-nila p-6 md:p-10"
                    >
                        <div className="grid gap-5 sm:grid-cols-2">
                            <label className="space-y-2">
                                <span className={fieldLabel}>
                                    Nama lengkap
                                    <span className="text-delima">*</span>
                                </span>
                                <input
                                    value={data.nama_pengirim}
                                    onChange={(event) =>
                                        setData(
                                            'nama_pengirim',
                                            event.target.value,
                                        )
                                    }
                                    className={field}
                                    placeholder="Nama Anda"
                                    autoComplete="name"
                                />
                                {errors.nama_pengirim && (
                                    <span className={fieldError}>
                                        {errors.nama_pengirim}
                                    </span>
                                )}
                            </label>

                            <label className="space-y-2">
                                <span className={fieldLabel}>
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
                                    className={field}
                                    placeholder="Telepon atau email"
                                    autoComplete="tel"
                                />
                                {errors.kontak_pengirim && (
                                    <span className={fieldError}>
                                        {errors.kontak_pengirim}
                                    </span>
                                )}
                            </label>
                        </div>

                        <div className="mt-5 space-y-2">
                            <span className={fieldLabel}>
                                Jenis masukan
                                <span className="text-delima">*</span>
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
                                            className={chip(active)}
                                        >
                                            {item}
                                        </button>
                                    );
                                })}
                            </div>
                            {errors.jenis_masukan && (
                                <span className={fieldError}>
                                    {errors.jenis_masukan}
                                </span>
                            )}
                        </div>

                        <label className="mt-5 block space-y-2">
                            <span className={fieldLabel}>Unit tujuan</span>
                            <div className="relative">
                                <DoorOpen className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2" />
                                <select
                                    value={data.unit_id}
                                    onChange={(event) =>
                                        setData('unit_id', event.target.value)
                                    }
                                    className={`${field} appearance-none pl-11`}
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
                                <span className={fieldError}>
                                    {errors.unit_id}
                                </span>
                            )}
                        </label>

                        <label className="mt-5 block space-y-2">
                            <span className={fieldLabel}>
                                Judul
                                <span className="text-delima">*</span>
                            </span>
                            <input
                                value={data.judul_masukan}
                                onChange={(event) =>
                                    setData('judul_masukan', event.target.value)
                                }
                                className={field}
                                placeholder="Ringkasan singkat masukan"
                            />
                            {errors.judul_masukan && (
                                <span className={fieldError}>
                                    {errors.judul_masukan}
                                </span>
                            )}
                        </label>

                        <label className="mt-5 block space-y-2">
                            <span className="flex items-center justify-between">
                                <span className={fieldLabel}>
                                    Isi masukan
                                    <span className="text-delima">*</span>
                                </span>
                                <span className="text-[15px] text-nila/80 tabular-nums">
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
                                className={`${field} resize-y leading-relaxed`}
                                placeholder="Tuliskan masukan Anda secara rinci"
                            />
                            {errors.isi_masukan && (
                                <span className={fieldError}>
                                    {errors.isi_masukan}
                                </span>
                            )}
                        </label>

                        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-abu pt-6">
                            <p className="flex max-w-xs items-start gap-2 text-[15px]">
                                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-laut" />
                                Data Anda hanya dipakai untuk menindaklanjuti
                                masukan.
                            </p>
                            <button
                                type="submit"
                                disabled={processing}
                                className={buttonDark}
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

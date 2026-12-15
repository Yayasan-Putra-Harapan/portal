import { Head, useForm } from '@inertiajs/react';
import { useRef } from 'react';
import { PageHero } from '@/components/portal/page-hero';
import type { UnitOption } from '@/components/portal/unit-filter';
import { useReveal } from '@/lib/gsap';
import { store } from '@/routes/public/feedback';

type Props = {
    units: UnitOption[];
    jenis: string[];
};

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

    const fieldClass =
        'w-full rounded-xl border border-line bg-paper px-4 py-3 text-ink transition-colors outline-none focus:border-forest';

    return (
        <div ref={scope}>
            <Head title="Kritik & Saran">
                <meta
                    name="description"
                    content="Kirim kritik, saran, keluhan, atau pertanyaan untuk Yayasan Putra Harapan Purwokerto."
                />
            </Head>

            <PageHero
                title="Kritik dan saran Anda."
                lead="Masukan Anda diteruskan langsung ke tim Humas yayasan. Sampaikan dengan jelas agar dapat ditindaklanjuti."
            />

            <section className="mx-auto max-w-3xl px-5 py-16 md:py-24">
                <form onSubmit={submit} className="space-y-6">
                    <div className="grid gap-6 sm:grid-cols-2">
                        <label className="space-y-2">
                            <span className="text-sm font-medium text-ink">
                                Nama lengkap
                            </span>
                            <input
                                value={data.nama_pengirim}
                                onChange={(event) =>
                                    setData('nama_pengirim', event.target.value)
                                }
                                className={fieldClass}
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
                                Kontak (telepon/email)
                            </span>
                            <input
                                value={data.kontak_pengirim}
                                onChange={(event) =>
                                    setData(
                                        'kontak_pengirim',
                                        event.target.value,
                                    )
                                }
                                className={fieldClass}
                                placeholder="0812xxxx atau email"
                                autoComplete="tel"
                            />
                            {errors.kontak_pengirim && (
                                <span className="text-sm text-red-600">
                                    {errors.kontak_pengirim}
                                </span>
                            )}
                        </label>
                    </div>

                    <div className="grid gap-6 sm:grid-cols-2">
                        <label className="space-y-2">
                            <span className="text-sm font-medium text-ink">
                                Unit tujuan
                            </span>
                            <select
                                value={data.unit_id}
                                onChange={(event) =>
                                    setData('unit_id', event.target.value)
                                }
                                className={fieldClass}
                            >
                                <option value="">Yayasan (umum)</option>
                                {units.map((unit) => (
                                    <option key={unit.id} value={unit.id}>
                                        {unit.nama}
                                    </option>
                                ))}
                            </select>
                            {errors.unit_id && (
                                <span className="text-sm text-red-600">
                                    {errors.unit_id}
                                </span>
                            )}
                        </label>

                        <label className="space-y-2">
                            <span className="text-sm font-medium text-ink">
                                Jenis masukan
                            </span>
                            <select
                                value={data.jenis_masukan}
                                onChange={(event) =>
                                    setData('jenis_masukan', event.target.value)
                                }
                                className={fieldClass}
                            >
                                {jenis.map((item) => (
                                    <option key={item} value={item}>
                                        {item}
                                    </option>
                                ))}
                            </select>
                            {errors.jenis_masukan && (
                                <span className="text-sm text-red-600">
                                    {errors.jenis_masukan}
                                </span>
                            )}
                        </label>
                    </div>

                    <label className="space-y-2">
                        <span className="text-sm font-medium text-ink">
                            Judul
                        </span>
                        <input
                            value={data.judul_masukan}
                            onChange={(event) =>
                                setData('judul_masukan', event.target.value)
                            }
                            className={fieldClass}
                            placeholder="Ringkasan singkat masukan"
                        />
                        {errors.judul_masukan && (
                            <span className="text-sm text-red-600">
                                {errors.judul_masukan}
                            </span>
                        )}
                    </label>

                    <label className="space-y-2">
                        <span className="text-sm font-medium text-ink">
                            Isi masukan
                        </span>
                        <textarea
                            value={data.isi_masukan}
                            onChange={(event) =>
                                setData('isi_masukan', event.target.value)
                            }
                            rows={6}
                            className={fieldClass}
                            placeholder="Tuliskan masukan Anda secara rinci"
                        />
                        {errors.isi_masukan && (
                            <span className="text-sm text-red-600">
                                {errors.isi_masukan}
                            </span>
                        )}
                    </label>

                    <button
                        type="submit"
                        disabled={processing}
                        className="inline-flex items-center justify-center rounded-xl bg-forest px-6 py-3 text-sm font-medium text-bone transition-colors hover:bg-forest-deep disabled:opacity-60"
                    >
                        {processing ? 'Mengirim…' : 'Kirim masukan'}
                    </button>
                </form>
            </section>
        </div>
    );
}

import { Head, Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { useRef } from 'react';
import { PageHero } from '@/components/portal/page-hero';
import { misi, ppdbUrl, values, yayasan } from '@/data/portal';
import { useReveal } from '@/lib/gsap';
import { units as unitsPage } from '@/routes/public';

const pengurus = [
    { name: 'KH. Ahmad Fauzi', role: 'Ketua yayasan' },
    { name: 'Hj. Siti Aminah, S.Pd.', role: 'Sekretaris' },
    { name: 'H. Muhammad Ridwan, S.E.', role: 'Bendahara' },
    { name: 'Ust. Zainal Arifin, S.Ag.', role: 'Bidang pendidikan' },
    { name: 'H. Sulaiman Hadi', role: 'Bidang sarana dan prasarana' },
    { name: 'Ust. Fathur Rahman, S.Pd.', role: 'Bidang kesiswaan' },
];

const fasilitas = [
    'Masjid dan aula serbaguna',
    'Asrama putra dan putri untuk SMP–SMA',
    'Perpustakaan dan ruang baca',
    'Laboratorium komputer dan sains',
    'Lapangan olahraga dan area bermain',
    'Ruang kelas dengan pendampingan wali kelas',
];

export default function PublicProfil() {
    const scope = useRef<HTMLDivElement>(null);

    useReveal(scope);

    return (
        <div ref={scope}>
            <Head title="Profil Yayasan">
                <meta
                    name="description"
                    content="Sejarah, visi, misi, nilai, dan struktur Yayasan Pendidikan Islam Putra Harapan Purwokerto."
                />
            </Head>

            <PageHero
                title="Yayasan yang tumbuh bersama Purwokerto."
                lead="Sejak awal, Putra Harapan dibangun sebagai tempat menyemai calon pemimpin: anak yang bertaqwa, berilmu, beramal, dan berakhlak mulia."
            >
                <Link
                    href={unitsPage()}
                    className="inline-flex items-center gap-2 bg-forest px-5 py-3 text-sm font-medium text-bone transition-colors hover:bg-forest-deep"
                >
                    Kenali empat jenjang
                    <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
            </PageHero>

            <section className="mx-auto max-w-6xl px-5 py-20 md:py-28">
                <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
                    <h2
                        data-reveal
                        className="max-w-sm font-display text-3xl leading-tight tracking-tight md:text-5xl"
                    >
                        Berawal dari satu lingkaran pembinaan.
                    </h2>
                    <div
                        data-reveal
                        className="space-y-6 text-base leading-relaxed text-ink/75 md:text-lg"
                    >
                        <p>
                            Yayasan Pendidikan Islam Putra Harapan berdiri di
                            Purwokerto Barat di bawah naungan Yayasan Islam
                            Abdul Mukti Purwokerto. Lembaga ini tumbuh dari
                            pendidikan usia dini dan sekolah dasar, lalu
                            menambah jenjang menengah dengan model boarding
                            school.
                        </p>
                        <p>
                            Hari ini empat unit berjalan bersama: PAUD Terpadu,
                            SD Terpadu, SMP Boarding School, dan SMA Boarding
                            School. Masing-masing punya kepala sekolah dan ritme
                            hariannya sendiri, tetapi kurikulum karakter,
                            pembiasaan ibadah, dan komunikasi dengan orang tua
                            dirawat dalam satu arah.
                        </p>
                        <p>
                            Yayasan tidak mengejar perubahan yang tergesa-gesa.
                            Yang dijaga adalah hal-hal yang berulang: guru
                            mengenal siswa, orang tua tahu perkembangan anak,
                            dan setiap jenjang menyiapkan langkah berikutnya.
                        </p>
                    </div>
                </div>
            </section>

            <section className="bg-forest text-bone">
                <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 md:py-28 lg:grid-cols-[1.1fr_0.9fr]">
                    <div data-reveal>
                        <h2 className="font-display text-3xl leading-tight tracking-tight md:text-5xl">
                            Visi
                        </h2>
                        <p className="mt-6 max-w-2xl font-display text-2xl leading-snug tracking-tight text-bone md:text-4xl">
                            Menjadi lembaga pendidikan Islam yang menyemai calon
                            pemimpin: bertaqwa, berilmu, beramal, dan berakhlak
                            mulia.
                        </p>
                    </div>

                    <div data-reveal>
                        <h2 className="font-display text-3xl leading-tight tracking-tight md:text-4xl">
                            Misi
                        </h2>
                        <ol className="mt-6 space-y-5">
                            {misi.map((item, index) => (
                                <li
                                    key={item}
                                    className="grid grid-cols-[28px_1fr] gap-3 text-sm leading-relaxed text-bone/75"
                                >
                                    <span className="font-display text-lg leading-none text-brass">
                                        {index + 1}
                                    </span>
                                    {item}
                                </li>
                            ))}
                        </ol>
                    </div>
                </div>
            </section>

            <section className="bg-paper">
                <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
                    <h2
                        data-reveal
                        className="max-w-lg font-display text-3xl leading-tight tracking-tight md:text-5xl"
                    >
                        Nilai yang dijaga setiap hari.
                    </h2>

                    <div className="mt-12 grid gap-x-12 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
                        {values.map((value) => (
                            <div key={value.title} data-reveal>
                                <h3 className="font-display text-2xl leading-tight tracking-tight text-forest">
                                    {value.title}
                                </h3>
                                <p className="mt-3 text-sm leading-relaxed text-ink/70">
                                    {value.description}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section className="mx-auto max-w-6xl px-5 py-20 md:py-28">
                <div className="grid gap-12 lg:grid-cols-2">
                    <div data-reveal>
                        <h2 className="font-display text-3xl leading-tight tracking-tight md:text-4xl">
                            Pengurus yayasan.
                        </h2>
                        <p className="mt-4 text-sm leading-relaxed text-ink/65">
                            Pengurus bekerja bersama kepala sekolah dan komite
                            untuk menjaga arah pendidikan, sarana, serta
                            keberlanjutan lembaga.
                        </p>
                        <ul className="mt-8 space-y-4">
                            {pengurus.map((person) => (
                                <li
                                    key={person.name}
                                    className="flex flex-wrap items-baseline justify-between gap-2"
                                >
                                    <span className="font-medium">
                                        {person.name}
                                    </span>
                                    <span className="text-sm text-ink/55">
                                        {person.role}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div data-reveal>
                        <h2 className="font-display text-3xl leading-tight tracking-tight md:text-4xl">
                            Fasilitas bersama.
                        </h2>
                        <p className="mt-4 text-sm leading-relaxed text-ink/65">
                            Sarana dipakai bergantian antarjenjang dan dirawat
                            bersama. Asrama menjadi bagian keseharian SMP dan
                            SMA Boarding School.
                        </p>
                        <ul className="mt-8 grid gap-3 text-sm text-ink/75">
                            {fasilitas.map((item) => (
                                <li key={item} className="flex gap-3">
                                    <span
                                        aria-hidden="true"
                                        className="mt-2 size-1 shrink-0 bg-brass"
                                    />
                                    {item}
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </section>

            <section className="bg-brass text-ink">
                <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-5 py-16 md:flex-row md:items-end md:py-20">
                    <div data-reveal>
                        <h2 className="max-w-2xl font-display text-3xl leading-tight tracking-tight md:text-5xl">
                            Ingin mengenal yayasan lebih dekat?
                        </h2>
                        <p className="mt-4 max-w-lg text-sm leading-relaxed text-ink/75 md:text-base">
                            Kunjungi unit yang dituju atau hubungi panitia PPDB
                            di{' '}
                            <span className="whitespace-nowrap">
                                {yayasan.ppdbPhone}
                            </span>
                            .
                        </p>
                    </div>
                    <a
                        href={ppdbUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 bg-forest px-5 py-3 text-sm font-medium text-bone transition-colors hover:bg-forest-deep"
                    >
                        Daftar PPDB
                        <ArrowRight className="size-4" aria-hidden="true" />
                    </a>
                </div>
            </section>
        </div>
    );
}

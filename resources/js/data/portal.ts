export type Post = {
    slug: string;
    category: 'berita' | 'pengumuman';
    title: string;
    unit: string;
    date: string;
    image: string | null;
    imageAlt?: string;
    excerpt: string;
    body: string[];
    pinned?: boolean;
};

export type AgendaItem = {
    date: string;
    time: string;
    title: string;
    location: string;
    unit: string;
    description: string;
};

export const yayasan = {
    name: 'Yayasan Pendidikan Islam Putra Harapan',
    intro: 'Satu yayasan yang menaungi unit pendidikan dari TPA, PG, TK, SD, hingga SMP dan SMA Boarding School. Anak bertumbuh dalam satu lingkaran pendidikan yang utuh: iman, ilmu, amal, dan akhlak.',
};

export const values = [
    {
        title: 'Bertaqwa',
        description:
            'Ibadah dan adab dibiasakan setiap hari, bukan hanya diajarkan di kelas.',
    },
    {
        title: 'Berilmu',
        description:
            'Literasi, numerasi, dan rasa ingin tahu dirawat sejak usia dini.',
    },
    {
        title: 'Beramal',
        description:
            'Belajar diarahkan pada manfaat: kerja kelompok, pelayanan, dan kepedulian.',
    },
    {
        title: 'Berakhlak mulia',
        description:
            'Senyum, sapa, dan salam menjadi kebiasaan yang dijaga bersama.',
    },
];

export const misi = [
    'Menyelenggarakan pendidikan Islam yang utuh dari PAUD hingga SMA dalam satu lingkaran pembinaan.',
    'Menguatkan karakter, ibadah, dan kepemimpinan melalui pembiasaan harian di sekolah dan asrama.',
    'Mengembangkan literasi, numerasi, sains, dan teknologi sesuai tahap perkembangan siswa.',
    'Membangun kemitraan dengan orang tua dan masyarakat untuk pendidikan yang berkelanjutan.',
];

export const news: Post[] = [
    {
        slug: 'haflah-akhirussanah-2026',
        category: 'berita',
        title: 'Haflah Akhirussanah dan Khotmil Qur’an 2026',
        unit: 'SD Putra Harapan',
        date: '2026-06-20',
        image: '/images/portal/sd-1.jpg',
        imageAlt:
            'Siswa, guru, dan orang tua berfoto bersama di panggung Haflah Akhirussanah',
        excerpt:
            'Penutupan tahun ajaran dirayakan bersama orang tua, guru, dan siswa dengan khotmil Qur’an dan penyerahan penghargaan.',
        body: [
            'Haflah Akhirussanah SD Terpadu Putra Harapan digelar di aula sekolah bersama orang tua dan wali siswa. Rangkaian acara dibuka dengan khotmil Qur’an, dilanjutkan pembacaan hasil belajar, dan penyerahan penghargaan.',
            'Kepala sekolah menyampaikan terima kasih kepada orang tua yang mendampingi anak-anak sepanjang tahun. Ia mengingatkan bahwa capaian akademik berjalan bersama pembiasaan adab dan ibadah.',
            'Acara ditutup dengan doa bersama dan ramah tamah. Foto bersama di panggung menjadi penanda kelas yang naik jenjang dan siswa yang melanjutkan ke SMP.',
        ],
    },
    {
        slug: 'outdoor-learning-fmipa-unsoed',
        category: 'berita',
        title: 'Outdoor Learning Experience: Belajar Sains di FMIPA UNSOED',
        unit: 'SMP Boarding School',
        date: '2026-10-14',
        image: '/images/portal/smp-3.jpeg',
        imageAlt:
            'Siswa SMP Boarding School mengikuti kegiatan outdoor learning di kampus',
        excerpt:
            'Siswa SMP Boarding School belajar kimia dan fisika langsung di laboratorium FMIPA UNSOED, lalu merangkumnya dalam proyek lintas mapel.',
        body: [
            'Siswa SMP Boarding School Putra Harapan mengikuti Outdoor Learning Experience ke Fakultas Matematika dan Ilmu Pengetahuan Alam UNSOED. Mereka melihat alat laboratorium, mencoba pengamatan sederhana, dan berdiskusi dengan dosen pendamping.',
            'Sepulang dari kampus, pengalaman itu diolah menjadi proyek lintas mapel. Siswa menulis laporan, membuat presentasi, dan mengaitkan temuan dengan materi informatika serta PJOK.',
            'Kegiatan ini menjadi bagian dari program literasi numerasi sekolah. Tujuannya bukan sekadar kunjungan, tetapi menghubungkan sains dengan pengalaman yang bisa diceritakan kembali.',
        ],
    },
    {
        slug: 'khotmil-quran-angkatan-xi',
        category: 'berita',
        title: 'Khotmil Qur’an Angkatan XI: Generasi Rabbani Berjiwa Qur’ani',
        unit: 'SMA Boarding School',
        date: '2026-05-25',
        image: '/images/portal/sma-1.jpg',
        imageAlt:
            'Siswa SMA Boarding School mengikuti Khotmil Qur’an dengan pakaian adat',
        excerpt:
            'Angkatan XI menutup rangkaian pembinaan Qur’an dengan khotmil dan doa bersama di aula sekolah.',
        body: [
            'SMA Boarding School Putra Harapan menggelar Khotmil Qur’an Angkatan XI dengan tema “Generasi Rabbani Berjiwa Qur’ani”. Siswa hadir bersama orang tua, guru, dan pengasuh asrama.',
            'Rangkaian acara mencakup pembacaan Qur’an, sambutan, dan doa bersama. Setiap siswa menerima kesempatan untuk menyampaikan kesan selama mengikuti pembinaan di asrama.',
            'Kepala sekolah berpesan agar kebiasaan membaca Qur’an tetap dijaga setelah lulus. “Yang dibawa bukan hanya hafalan, tetapi cara menjaga waktu dan adab,” ujarnya.',
        ],
    },
    {
        slug: 'hari-santri-nasional-2026',
        category: 'berita',
        title: 'Peringatan Hari Santri Nasional 2026 di Lingkungan Putra Harapan',
        unit: 'Yayasan',
        date: '2026-10-22',
        image: '/images/portal/smp-2.jpeg',
        imageAlt:
            'Poster kegiatan peringatan Hari Santri Nasional dan Shalat Istisqa',
        excerpt:
            'Seluruh unit mengikuti rangkaian peringatan Hari Santri Nasional, termasuk Shalat Istisqa berjamaah dan pembacaan doa.',
        body: [
            'Yayasan Putra Harapan memperingati Hari Santri Nasional bersama seluruh unit pendidikan. Kegiatan dipusatkan di lapangan asrama dan diikuti siswa, guru, serta tenaga kependidikan.',
            'Rangkaian acara diawali dengan Shalat Istisqa berjamaah, dilanjutkan pembacaan doa dan tausiyah singkat. Siswa mengenakan pakaian bernuansa putih sebagai tanda kebersamaan.',
            'Panitia mengingatkan bahwa peringatan ini menjadi momentum untuk merawat ilmu, adab, dan kepedulian terhadap lingkungan sekitar.',
        ],
    },
    {
        slug: 'prestasi-siswa-sd',
        category: 'berita',
        title: 'Semangat Juara: Siswa SD Putra Harapan Raih Prestasi',
        unit: 'SD Putra Harapan',
        date: '2026-08-12',
        image: '/images/portal/sd-5.jpg',
        imageAlt: 'Siswa SD Putra Harapan memegang piala dan trofi',
        excerpt:
            'Siswa SD Terpadu Putra Harapan membawa pulang sejumlah piala dari lomba antar sekolah di Purwokerto.',
        body: [
            'Siswa SD Terpadu Putra Harapan mengikuti sejumlah lomba antar sekolah di Purwokerto. Mereka membawa pulang piala dari cabang olahraga, seni, dan hafalan.',
            'Guru pembina mendampingi latihan di luar jam belajar. Menurutnya, yang paling penting bukan pialanya, tetapi keberanian mencoba dan kebiasaan berlatih.',
            'Prestasi ini disampaikan dalam upacara bendera sebagai apresiasi sekaligus penyemangat bagi siswa lain.',
        ],
    },
    {
        slug: 'workshop-literasi-numerasi-guru',
        category: 'berita',
        title: 'Workshop Literasi Numerasi dan Refleksi Guru',
        unit: 'SMP Boarding School',
        date: '2026-10-24',
        image: '/images/portal/smp-1.jpeg',
        imageAlt:
            'Guru-guru mengikuti workshop literasi numerasi di ruang kelas',
        excerpt:
            'Guru SMP Boarding School mengikuti workshop untuk menguatkan pembelajaran literasi numerasi dan refleksi praktik kelas.',
        body: [
            'Guru SMP Boarding School Putra Harapan mengikuti workshop bertema peningkatan kemampuan literasi numerasi dan refleksi guru. Kegiatan berlangsung di ruang pertemuan sekolah dengan pendampingan fasilitator.',
            'Peserta membedah contoh soal kontekstual, menyusun rencana pembelajaran, dan mendiskusikan cara menilai pemahaman siswa. Refleksi dilakukan berpasangan agar umpan baliknya konkret.',
            'Hasil workshop akan dicoba di kelas masing-masing dan dievaluasi pada pertemuan berikutnya. Sekolah menargetkan perbaikan bertahap, bukan perubahan yang tergesa-gesa.',
        ],
    },
];

export const announcements: Post[] = [
    {
        slug: 'penerimaan-murid-baru-2027-2028',
        category: 'pengumuman',
        title: 'Pembukaan Penerimaan Murid Baru 2027/2028',
        unit: 'Yayasan',
        date: '2026-11-01',
        image: null,
        excerpt:
            'Pendaftaran jenjang PAUD, SD, SMP, dan SMA Boarding School Putra Harapan dibuka. Simak alur dan jadwalnya.',
        pinned: true,
        body: [
            'Penerimaan Murid Baru (PMB) tahun ajaran 2027/2028 dibuka untuk empat jenjang: PAUD, SD, SMP, dan SMA Boarding School Putra Harapan. Pendaftaran dapat dilakukan melalui tautan resmi masing-masing unit.',
            'Calon orang tua dapat mengikuti Open House dan Trial Class untuk mengenal program, fasilitas, dan pendampingan di setiap jenjang. Jadwal kegiatan diumumkan melalui halaman agenda.',
            'Informasi lebih lanjut dapat ditanyakan kepada panitia PMB di 0877-1870-7000 atau lpaputraharapanpurwokerto@gmail.com.',
        ],
    },
    {
        slug: 'jadwal-pas-ganjil-2026-2027',
        category: 'pengumuman',
        title: 'Jadwal Penilaian Akhir Semester Ganjil 2026/2027',
        unit: 'Yayasan',
        date: '2026-11-25',
        image: null,
        excerpt:
            'Penilaian Akhir Semester Ganjil dilaksanakan pada 1–12 Desember 2026. Berikut ketentuan umumnya.',
        body: [
            'Penilaian Akhir Semester (PAS) Ganjil tahun ajaran 2026/2027 dilaksanakan pada 1–12 Desember 2026. Jadwal rinci per mata pelajaran diumumkan oleh wali kelas masing-masing.',
            'Siswa diharapkan hadir tepat waktu, membawa perlengkapan ujian, dan mengikuti tata tertib selama penilaian. Siswa asrama mengikuti jadwal belajar malam bersama pendamping.',
            'Ketidakhadiran karena sakit atau keperluan mendesak harus disertai keterangan tertulis dari orang tua atau wali.',
        ],
    },
    {
        slug: 'libur-semester-ganjil',
        category: 'pengumuman',
        title: 'Libur Semester Ganjil dan Awal Kegiatan Semester Genap',
        unit: 'Yayasan',
        date: '2026-12-18',
        image: null,
        excerpt:
            'Libur semester ganjil berlangsung 21 Desember 2026–2 Januari 2027. Kegiatan belajar dimulai kembali 4 Januari 2027.',
        body: [
            'Libur semester ganjil berlangsung 21 Desember 2026 sampai 2 Januari 2027. Selama libur, kantor yayasan tetap melayani informasi administrasi pada hari kerja.',
            'Kegiatan belajar semester genap dimulai 4 Januari 2027. Siswa asrama kembali masuk sehari sebelumnya untuk persiapan dan pembinaan awal.',
            'Orang tua diharapkan mendampingi anak menjaga ritme tidur, ibadah, dan membaca selama libur.',
        ],
    },
    {
        slug: 'upacara-hari-santri',
        category: 'pengumuman',
        title: 'Upacara dan Shalat Istisqa Hari Santri Nasional',
        unit: 'Yayasan',
        date: '2026-10-15',
        image: null,
        excerpt:
            'Seluruh siswa dan tenaga kependidikan mengikuti upacara dan Shalat Istisqa pada 22 Oktober 2026 pukul 07.00 WIB.',
        body: [
            'Dalam rangka Hari Santri Nasional, seluruh siswa dan tenaga kependidikan mengikuti upacara dan Shalat Istisqa pada 22 Oktober 2026 pukul 07.00 WIB di lapangan asrama.',
            'Peserta mengenakan pakaian bernuansa putih dan membawa perlengkapan ibadah masing-masing. Kegiatan berlangsung hingga selesai dan diakhiri dengan doa bersama.',
        ],
    },
    {
        slug: 'administrasi-tahap-ii',
        category: 'pengumuman',
        title: 'Pembayaran Administrasi Tahap II Tahun 2026',
        unit: 'Yayasan',
        date: '2026-09-10',
        image: null,
        excerpt:
            'Pembayaran administrasi tahap II dapat dilakukan pada 15–30 September 2026 melalui tata cara yang berlaku di masing-masing unit.',
        body: [
            'Pembayaran administrasi tahap II tahun 2026 dilaksanakan pada 15–30 September 2026. Tata cara pembayaran mengikuti ketentuan yang diumumkan oleh unit masing-masing.',
            'Orang tua dapat menghubungi bagian administrasi unit untuk memastikan nominal dan bukti pembayaran. Simpan bukti transfer sampai konfirmasi diterima.',
        ],
    },
];

export const posts: Post[] = [...news, ...announcements];

export const agenda: AgendaItem[] = [
    {
        date: '2026-11-17',
        time: '08.00–11.00',
        title: 'Open House PAUD dan SD',
        location: 'Kompleks Yayasan Putra Harapan',
        unit: 'PAUD & SD',
        description:
            'Kunjungan kelas, perkenalan guru, dan tanya jawab bersama orang tua.',
    },
    {
        date: '2026-11-22',
        time: '08.30–11.30',
        title: 'Trial Class SMP Boarding School',
        location: 'SMP Boarding School Putra Harapan',
        unit: 'SMP',
        description:
            'Siswa kelas VI mencoba satu sesi belajar dan melihat kehidupan asrama.',
    },
    {
        date: '2026-11-29',
        time: '09.00–12.00',
        title: 'Campus Visit dan Konsultasi Studi Lanjut',
        location: 'SMA Boarding School Putra Harapan',
        unit: 'SMA',
        description:
            'Diskusi program SMA, jalur masuk perguruan tinggi, dan beasiswa.',
    },
    {
        date: '2026-12-05',
        time: '19.00–21.00',
        title: 'Mabit dan Muhasabah Akhir Semester',
        location: 'Asrama Putra Harapan',
        unit: 'SMP & SMA',
        description: 'Malam bina iman dan taqwa untuk menutup semester ganjil.',
    },
    {
        date: '2026-12-13',
        time: '07.00–10.00',
        title: 'Awwalussanah dan Doa Bersama',
        location: 'Lapangan Putra Harapan',
        unit: 'Yayasan',
        description:
            'Doa bersama orang tua, guru, dan siswa menyambut semester genap.',
    },
    {
        date: '2027-01-08',
        time: '07.00',
        title: 'Awal Kegiatan Belajar Semester Genap',
        location: 'Seluruh unit',
        unit: 'Yayasan',
        description:
            'Hari pertama kegiatan belajar setelah libur semester ganjil.',
    },
];

export const ppdb = {
    year: '2027/2028',
    intro: 'Pendaftaran dibuka untuk TPA, PG, TK, SD, SMP, SMP Boarding, SMA, dan SMA Boarding School. Pilih jenjang, ikuti alurnya, dan hubungi panitia bila ada yang perlu ditanyakan.',
    steps: [
        {
            title: 'Pilih jenjang',
            description:
                'Baca profil dan program setiap unit, lalu tentukan jenjang yang sesuai dengan usia anak.',
        },
        {
            title: 'Daftar lewat tautan resmi',
            description:
                'Isi formulir pendaftaran unit yang dituju. Simpan nomor pendaftaran yang muncul.',
        },
        {
            title: 'Lengkapi berkas',
            description:
                'Siapkan akta kelahiran, kartu keluarga, rapor terakhir, dan pas foto sesuai ketentuan unit.',
        },
        {
            title: 'Ikuti wawancara dan observasi',
            description:
                'Panitia menghubungi untuk menjadwalkan wawancara orang tua dan observasi kesiapan anak.',
        },
    ],
    requirements: [
        'Akta kelahiran dan kartu keluarga',
        'Rapor dua semester terakhir untuk pendaftar SD, SMP, dan SMA',
        'Pas foto terbaru ukuran 3×4 sebanyak dua lembar',
        'Kartu identitas orang tua atau wali',
        'Surat keterangan pindah bagi siswa dari sekolah lain',
    ],
    schedule: [
        { label: 'Pembukaan pendaftaran', date: '1 November 2026' },
        { label: 'Open House dan Trial Class', date: '17–29 November 2026' },
        { label: 'Wawancara dan observasi', date: '1–12 Desember 2026' },
        { label: 'Pengumuman hasil', date: '9 Januari 2027' },
        { label: 'Daftar ulang', date: '11–16 Januari 2027' },
    ],
    links: [
        { unit: 'PAUD & SD', url: 'https://bit.ly/ayosekolahdiputraharapan' },
        {
            unit: 'SMP Boarding School',
            url: 'https://docs.google.com/forms/d/e/1FAIpQLSeAi5GGEyUhkek41X8myOhnrA-6qNMJZdtOUJj-lpeKYUC8rQ/viewform',
        },
        { unit: 'SMA Boarding School', url: 'https://s.id/DaftarSMABSPH' },
    ],
    faqs: [
        {
            question: 'Apakah SMP dan SMA wajib mondok?',
            answer: 'Ya. SMP dan SMA Putra Harapan berjalan sebagai boarding school. Pendampingan asrama menjadi bagian dari program sekolah.',
        },
        {
            question: 'Apakah tersedia beasiswa?',
            answer: 'Tersedia beasiswa terbatas bagi siswa berprestasi dan keluarga yang membutuhkan. Informasi dan syaratnya dapat ditanyakan ke panitia PMB.',
        },
        {
            question: 'Bisakah mendaftar setelah jadwal dibuka?',
            answer: 'Pendaftaran susulan dapat dipertimbangkan bila kuota masih tersedia. Hubungi panitia untuk memastikan.',
        },
        {
            question: 'Bagaimana cara melihat fasilitas sekolah?',
            answer: 'Ikuti Open House atau ajukan kunjungan melalui panitia PMB. Kunjungan dilakukan pada hari kerja agar tidak mengganggu kegiatan belajar.',
        },
    ],
};

export function formatDate(iso: string, style: 'long' | 'short' = 'long') {
    return new Date(`${iso}T00:00:00`).toLocaleDateString(
        'id-ID',
        style === 'long'
            ? { day: 'numeric', month: 'long', year: 'numeric' }
            : { day: 'numeric', month: 'short', year: 'numeric' },
    );
}

export function dateParts(iso: string) {
    const date = new Date(`${iso}T00:00:00`);

    return {
        day: String(date.getDate()).padStart(2, '0'),
        month: date.toLocaleDateString('id-ID', { month: 'short' }),
        year: date.getFullYear(),
        weekday: date.toLocaleDateString('id-ID', { weekday: 'long' }),
    };
}

export function findPost(slug: string) {
    return posts.find((post) => post.slug === slug);
}

export function latestPosts(count = 3) {
    return [...news]
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, count);
}

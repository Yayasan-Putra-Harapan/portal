export const yayasan = {
    name: 'Yayasan Pendidikan Islam Putra Harapan',
    intro: 'Satu yayasan yang menaungi unit pendidikan dari TPA, PG, TK, SD, SMP, hingga SMA, dengan pilihan boarding di SMP dan SMA. Anak bertumbuh dalam satu lingkaran pendidikan yang utuh: iman, ilmu, amal, dan akhlak.',
};

export const ppdb = {
    year: '2027/2028',
    intro: 'Pendaftaran dibuka untuk TPA, PG, TK, SD, SMP, dan SMA, dengan pilihan boarding di SMP dan SMA. Pilih jenjang, ikuti alurnya, dan hubungi panitia bila ada yang perlu ditanyakan.',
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
            unit: 'SMP',
            url: 'https://docs.google.com/forms/d/e/1FAIpQLSeAi5GGEyUhkek41X8myOhnrA-6qNMJZdtOUJj-lpeKYUC8rQ/viewform',
        },
        { unit: 'SMA', url: 'https://s.id/DaftarSMABSPH' },
    ],
    faqs: [
        {
            question: 'Apakah SMP dan SMA wajib mondok?',
            answer: 'Tidak. Boarding adalah pilihan bagi siswa SMP dan SMA yang ingin tinggal di asrama.',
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

/** Ubah nomor lokal (08…) ke format internasional untuk wa.me. */
export function whatsappUrl(phone: string): string {
    return `https://wa.me/${phone.replace(/\D/g, '').replace(/^0/, '62')}`;
}

export type MdmUnit = {
    id: number;
    kode: string;
    nama: string;
    jenjang: string;
    alamat: string | null;
    telepon: string | null;
    email: string | null;
    kepala_sekolah: string | null;
};

export type MdmEkstrakurikuler = {
    id: number;
    nama: string;
    unit: string | null;
    unit_nama: string | null;
    kategori: string;
    kuota: number | null;
    deskripsi: string | null;
};

export type MdmBangunan = {
    id: number;
    nama: string;
    unit: string | null;
    lantai: number;
    luas: number | null;
    total_ruang: number;
};

export type MdmFacilities = {
    bangunan: number;
    ruang: number;
    luas: number;
    lantai: number;
    laboratorium: number;
    kelas: number;
};

export const kategoriLabel: Record<string, string> = {
    keagamaan: 'Keagamaan',
    seni_budaya: 'Seni & budaya',
    olahraga: 'Olahraga',
    akademik_ilmiah: 'Akademik & ilmiah',
    wajib: 'Wajib',
    pilihan: 'Pilihan',
};

export function kategoriName(kategori: string): string {
    return kategoriLabel[kategori] ?? kategori;
}

/** Group extracurriculars by category, keeping a stable display order. */
export function groupEkstrakurikuler(items: MdmEkstrakurikuler[]) {
    const order = [
        'keagamaan',
        'akademik_ilmiah',
        'seni_budaya',
        'olahraga',
        'wajib',
        'pilihan',
    ];

    return order
        .map((key) => ({
            key,
            label: kategoriName(key),
            items: items.filter((item) => item.kategori === key),
        }))
        .filter((group) => group.items.length > 0);
}

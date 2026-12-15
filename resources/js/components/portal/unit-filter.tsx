import { router } from '@inertiajs/react';

export type UnitOption = {
    id: number;
    kode: string;
    nama: string;
    jenjang: string;
};

export function UnitFilter({
    units,
    current,
    url,
}: {
    units: UnitOption[];
    current: number | null;
    url: string;
}) {
    if (units.length === 0) {
        return null;
    }

    return (
        <label className="flex items-center gap-3 text-sm text-ink/65">
            <span className="hidden sm:inline">Filter unit</span>
            <select
                value={current ?? ''}
                onChange={(event) => {
                    const value = event.target.value;

                    router.get(url, value ? { unit_id: value } : {}, {
                        preserveState: true,
                        preserveScroll: true,
                        replace: true,
                    });
                }}
                aria-label="Filter berdasarkan unit sekolah"
                className="h-10 rounded-xl border border-line bg-paper px-3 text-ink transition-colors outline-none focus:border-forest"
            >
                <option value="">Semua unit</option>
                {units.map((unit) => (
                    <option key={unit.id} value={unit.id}>
                        {unit.nama}
                    </option>
                ))}
            </select>
        </label>
    );
}

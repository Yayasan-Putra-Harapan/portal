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
        <label className="flex items-center gap-3 text-base font-semibold">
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
                className="h-12 max-w-full rounded-xl border-2 border-nila bg-white px-3 text-base font-medium text-nila transition-colors focus:border-laut"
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

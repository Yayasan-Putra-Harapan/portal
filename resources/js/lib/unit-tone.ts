/**
 * Tile colour of each education unit, borrowed from what the children wear:
 * yellow for early childhood, red for SD, navy for SMP, white for SMA.
 */
const unitTones: Record<string, string> = {
    tpa: 'bg-kunyit-muda text-nila',
    pg: 'bg-kunyit text-nila',
    tk: 'bg-kunyit-tua text-nila',
    sd: 'bg-delima text-white',
    smp: 'bg-nila text-white',
    sma: 'bg-white text-nila',
};

export function unitTone(slug: string): string {
    return unitTones[slug] ?? 'bg-langit text-nila';
}

/** Reads "6–12 tahun" as an inclusive age range; null when it has no range. */
export function parseAgeRange(ages: string): [number, number] | null {
    const match = /(\d+)\D+(\d+)/.exec(ages);

    return match ? [Number(match[1]), Number(match[2])] : null;
}

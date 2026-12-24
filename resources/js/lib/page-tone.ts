/**
 * Tile colour of each public page. The hero and the header at the top of the
 * page both read it, so they always form one block.
 */
export type PageTone = 'laut' | 'nila' | 'delima' | 'kunyit' | 'langit';

export const toneClasses: Record<PageTone, string> = {
    laut: 'bg-laut text-white',
    nila: 'bg-nila text-white',
    delima: 'bg-delima text-white',
    kunyit: 'bg-kunyit text-nila',
    langit: 'bg-langit text-nila',
};

const pageTones: [prefix: string, tone: PageTone][] = [
    ['/unit-pendidikan', 'langit'],
    ['/program', 'nila'],
    ['/pengumuman', 'kunyit'],
    ['/agenda', 'langit'],
    ['/galeri', 'delima'],
    ['/survei', 'kunyit'],
    ['/masukan', 'langit'],
    ['/kontak', 'nila'],
];

export function pageTone(url: string): PageTone {
    return pageTones.find(([prefix]) => url.startsWith(prefix))?.[1] ?? 'laut';
}

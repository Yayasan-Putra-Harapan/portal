/** Shared class names of the public "Bintang Delapan" look. */

export const container = 'mx-auto max-w-[82rem] px-5 md:px-8';

export const heading =
    'font-kufi text-[clamp(2rem,4.4vw,3.75rem)] leading-[1.08] font-bold tracking-tight';

const button =
    'inline-flex items-center justify-center gap-2.5 rounded-xl px-6 text-base font-semibold transition-colors';

export const buttonAccent = `${button} bg-kunyit py-4 text-nila hover:bg-kunyit-muda`;

export const buttonDark = `${button} bg-nila py-4 text-white hover:bg-laut disabled:opacity-60`;

export const buttonOutline = `${button} border-2 border-current py-3.5 underline-offset-4 hover:underline`;

export const textLink =
    'underline decoration-kunyit decoration-2 underline-offset-[6px]';

export const field =
    'w-full rounded-xl border-2 border-abu bg-white px-4 py-3 text-base text-nila transition-colors outline-none placeholder:text-nila/60 focus:border-laut';

export const fieldLabel = 'flex items-center gap-1 text-base font-semibold';

export const fieldError = 'block text-[15px] font-medium text-delima';

/** Toggle chip: filters, feedback types, survey ratings. */
export const chip = (active: boolean): string =>
    `rounded-xl border-2 px-4 py-2.5 text-[15px] font-semibold transition-colors ${
        active
            ? 'border-nila bg-nila text-white'
            : 'border-abu bg-white text-nila hover:border-nila'
    }`;

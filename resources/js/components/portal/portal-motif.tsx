import { useId } from 'react';

type MotifVariant = 'star' | 'grid' | 'dots' | 'khatam';

/**
 * Geometric background motif drawn from the yayasan identity: an eight-point
 * star (two overlapping squares), blueprint grid, or quiet dots. Decorative
 * only; colour comes from `currentColor` so callers set the tone.
 */
export function PortalMotif({
    variant = 'star',
    className = '',
}: {
    variant?: MotifVariant;
    className?: string;
}) {
    const id = useId();
    const patternId = `portal-motif-${id.replace(/[^a-zA-Z0-9_-]/g, '')}`;

    return (
        <svg
            aria-hidden="true"
            focusable="false"
            className={`pointer-events-none absolute inset-0 size-full ${className}`}
        >
            <defs>
                {variant === 'star' && (
                    <pattern
                        id={patternId}
                        width="88"
                        height="88"
                        patternUnits="userSpaceOnUse"
                    >
                        <g fill="none" stroke="currentColor" strokeWidth="0.8">
                            <rect x="31" y="31" width="26" height="26" />
                            <rect
                                x="31"
                                y="31"
                                width="26"
                                height="26"
                                transform="rotate(45 44 44)"
                            />
                            <circle cx="44" cy="44" r="5.5" />
                            <path d="M44 0v21M44 67v21M0 44h21M67 44h21" />
                        </g>
                    </pattern>
                )}

                {variant === 'khatam' && (
                    <pattern
                        id={patternId}
                        width="120"
                        height="120"
                        patternUnits="userSpaceOnUse"
                    >
                        <g fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M60 0 77.6 17.6 102.4 17.6 102.4 42.4 120 60 102.4 77.6 102.4 102.4 77.6 102.4 60 120 42.4 102.4 17.6 102.4 17.6 77.6 0 60 17.6 42.4 17.6 17.6 42.4 17.6Z" />
                            <path d="M0 0 17.6 17.6M120 0 102.4 17.6M0 120 17.6 102.4M120 120 102.4 102.4" />
                        </g>
                    </pattern>
                )}

                {variant === 'grid' && (
                    <pattern
                        id={patternId}
                        width="36"
                        height="36"
                        patternUnits="userSpaceOnUse"
                    >
                        <g fill="none" stroke="currentColor" strokeWidth="0.7">
                            <path d="M36 0H0V36" />
                            <path d="M18 0v36M0 18h36" strokeOpacity="0.45" />
                        </g>
                    </pattern>
                )}

                {variant === 'dots' && (
                    <pattern
                        id={patternId}
                        width="26"
                        height="26"
                        patternUnits="userSpaceOnUse"
                    >
                        <circle cx="3" cy="3" r="1.2" fill="currentColor" />
                    </pattern>
                )}
            </defs>

            <rect width="100%" height="100%" fill={`url(#${patternId})`} />
        </svg>
    );
}

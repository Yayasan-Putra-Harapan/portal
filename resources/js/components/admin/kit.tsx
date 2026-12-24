import { Link } from '@inertiajs/react';
import { AlertCircle, Loader2, Search } from 'lucide-react';
import type { ComponentProps, KeyboardEvent, ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { controlClass, panelClass, type Tone } from '@/lib/admin-ui';
import { cn } from '@/lib/utils';

export function AdminPage({ children }: { children: ReactNode }) {
    return (
        <div className="mx-auto flex w-full max-w-[84rem] flex-1 flex-col gap-4 px-4 py-4 md:px-6 md:py-5">
            {children}
        </div>
    );
}

export function PageHeader({
    title,
    meta,
    children,
}: {
    title: string;
    meta?: ReactNode;
    children?: ReactNode;
}) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
            <div className="min-w-0">
                <h1 className="font-kufi text-xl leading-tight font-bold tracking-tight">
                    {title}
                </h1>
                {meta && (
                    <p className="mt-1 text-sm text-muted-foreground">{meta}</p>
                )}
            </div>
            {children && (
                <div className="flex flex-wrap items-center gap-2">
                    {children}
                </div>
            )}
        </div>
    );
}

export function Panel({
    title,
    description,
    action,
    className,
    children,
}: {
    title: string;
    description?: string;
    action?: ReactNode;
    className?: string;
    children: ReactNode;
}) {
    return (
        <section className={cn(panelClass, 'min-w-0 overflow-hidden')}>
            <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
                <div className="min-w-0">
                    <h2 className="text-sm font-semibold">{title}</h2>
                    {description && (
                        <p className="text-[13px] text-muted-foreground">
                            {description}
                        </p>
                    )}
                </div>
                {action}
            </div>
            <div className={className}>{children}</div>
        </section>
    );
}

export function PanelLink({
    href,
    children,
}: {
    href: string;
    children: ReactNode;
}) {
    return (
        <Link
            href={href}
            className="shrink-0 text-[13px] font-medium text-primary underline-offset-4 hover:underline"
        >
            {children}
        </Link>
    );
}

export type Stat = { label: string; value: ReactNode; hint?: string };

/** One bordered strip of figures; cells share hairlines. */
export function StatStrip({ items }: { items: Stat[] }) {
    return (
        <dl
            className={cn(
                panelClass,
                'grid grid-cols-2 gap-px overflow-hidden bg-border',
                items.length === 6
                    ? 'sm:grid-cols-3 xl:grid-cols-6'
                    : 'lg:grid-cols-4',
            )}
        >
            {items.map((item) => (
                <div key={item.label} className="bg-card px-4 py-3">
                    <dt className="text-[13px] text-muted-foreground">
                        {item.label}
                    </dt>
                    <dd className="mt-0.5 text-xl font-semibold tabular-nums">
                        {item.value}
                    </dd>
                    {item.hint && (
                        <dd className="text-[13px] text-muted-foreground">
                            {item.hint}
                        </dd>
                    )}
                </div>
            ))}
        </dl>
    );
}

const dotTones: Record<Tone, string> = {
    ok: 'bg-emerald-500',
    info: 'bg-sky-500',
    warning: 'bg-amber-500',
    danger: 'bg-red-500',
    neutral: 'bg-muted-foreground/50',
};

/** Coloured dot with a written label, so colour never stands alone. */
export function StatusDot({
    tone,
    children,
}: {
    tone: Tone;
    children: ReactNode;
}) {
    return (
        <span className="inline-flex items-center gap-1.5 text-[13px] whitespace-nowrap">
            <span
                aria-hidden="true"
                className={cn('size-2 shrink-0 rounded-full', dotTones[tone])}
            />
            {children}
        </span>
    );
}

export function SearchField({
    value,
    placeholder,
    onSearch,
}: {
    value: string | null;
    placeholder: string;
    onSearch: (term: string) => void;
}) {
    const [term, setTerm] = useState(value ?? '');

    useEffect(() => setTerm(value ?? ''), [value]);

    return (
        <form
            role="search"
            className="relative min-w-0 flex-1 sm:max-w-72"
            onSubmit={(event) => {
                event.preventDefault();
                onSearch(term.trim());
            }}
        >
            <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
                type="search"
                value={term}
                onChange={(event) => setTerm(event.target.value)}
                placeholder={placeholder}
                aria-label={placeholder}
                className="h-8 pl-8"
            />
        </form>
    );
}

export function SelectField({ className, ...props }: ComponentProps<'select'>) {
    return <select className={cn(controlClass, 'h-9', className)} {...props} />;
}

export function EmptyState({
    children,
    action,
}: {
    children: ReactNode;
    action?: ReactNode;
}) {
    return (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-input px-6 py-10 text-center text-sm text-muted-foreground">
            <p>{children}</p>
            {action}
        </div>
    );
}

export function Pager({
    page,
}: {
    page: {
        total: number;
        from: number | null;
        to: number | null;
        prev_page_url: string | null;
        next_page_url: string | null;
    };
}) {
    if (page.total === 0) {
        return null;
    }

    return (
        <div className="flex items-center justify-between gap-3 text-[13px] text-muted-foreground">
            <span className="tabular-nums">
                {page.from ?? 0}–{page.to ?? 0} dari {page.total}
            </span>
            <div className="flex gap-2">
                {page.prev_page_url && (
                    <Button variant="outline" size="sm" asChild>
                        <Link href={page.prev_page_url}>Sebelumnya</Link>
                    </Button>
                )}
                {page.next_page_url && (
                    <Button variant="outline" size="sm" asChild>
                        <Link href={page.next_page_url}>Berikutnya</Link>
                    </Button>
                )}
            </div>
        </div>
    );
}

export type TabItem = {
    key: string;
    label: string;
    count?: number;
    invalid?: boolean;
};

export function TabStrip({
    label,
    items,
    active,
    onChange,
}: {
    label: string;
    items: TabItem[];
    active: string;
    onChange: (key: string) => void;
}) {
    const refs = useRef<Array<HTMLButtonElement | null>>([]);

    const handleKeyDown = (
        event: KeyboardEvent<HTMLButtonElement>,
        index: number,
    ) => {
        const targets: Record<string, number> = {
            ArrowRight: (index + 1) % items.length,
            ArrowLeft: (index - 1 + items.length) % items.length,
            Home: 0,
            End: items.length - 1,
        };
        const next = targets[event.key];

        if (next === undefined) {
            return;
        }

        event.preventDefault();
        onChange(items[next].key);
        refs.current[next]?.focus();
    };

    return (
        <div
            role="tablist"
            aria-label={label}
            className="flex [scrollbar-width:none] gap-5 overflow-x-auto border-b border-border"
        >
            {items.map((item, index) => {
                const isActive = item.key === active;

                return (
                    <button
                        key={item.key}
                        ref={(node) => {
                            refs.current[index] = node;
                        }}
                        type="button"
                        role="tab"
                        id={`tab-${item.key}`}
                        aria-selected={isActive}
                        aria-controls={`panel-${item.key}`}
                        tabIndex={isActive ? 0 : -1}
                        onClick={() => onChange(item.key)}
                        onKeyDown={(event) => handleKeyDown(event, index)}
                        className={cn(
                            'inline-flex shrink-0 items-center gap-1.5 border-b-2 px-0.5 py-2 text-sm font-medium outline-none focus-visible:bg-accent',
                            isActive
                                ? 'border-primary text-primary'
                                : 'border-transparent text-muted-foreground hover:text-foreground',
                        )}
                    >
                        {item.label}
                        {item.count !== undefined && (
                            <span className="text-[13px] font-normal tabular-nums">
                                {item.count}
                            </span>
                        )}
                        {item.invalid && (
                            <AlertCircle
                                className="size-3.5 text-destructive"
                                aria-label="Ada isian yang perlu diperbaiki"
                            />
                        )}
                    </button>
                );
            })}
        </div>
    );
}

export function Field({
    id,
    label,
    hint,
    error,
    count,
    optional = false,
    className,
    children,
}: {
    id?: string;
    label: string;
    hint?: ReactNode;
    error?: string;
    count?: string;
    optional?: boolean;
    className?: string;
    children: ReactNode;
}) {
    return (
        <div className={cn('grid content-start gap-1.5', className)}>
            <div className="flex items-baseline justify-between gap-2">
                <Label htmlFor={id}>
                    {label}
                    {optional && (
                        <span className="font-normal text-muted-foreground">
                            {' '}
                            (opsional)
                        </span>
                    )}
                </Label>
                {count && (
                    <span className="text-xs text-muted-foreground tabular-nums">
                        {count}
                    </span>
                )}
            </div>
            {children}
            {hint && (
                <p className="text-[13px] text-muted-foreground">{hint}</p>
            )}
            <InputError message={error} />
        </div>
    );
}

export function TextField({
    id,
    label,
    value,
    onChange,
    hint,
    error,
    optional,
    showCount = false,
    rows,
    className,
    ...props
}: {
    id: string;
    label: string;
    value: string;
    onChange: (value: string) => void;
    hint?: ReactNode;
    error?: string;
    optional?: boolean;
    showCount?: boolean;
    /** Renders a textarea with this many rows. */
    rows?: number;
    className?: string;
} & Pick<
    ComponentProps<'input'>,
    'type' | 'placeholder' | 'maxLength' | 'min' | 'max' | 'autoFocus'
>) {
    const { maxLength, placeholder, autoFocus } = props;

    return (
        <Field
            id={id}
            label={label}
            hint={hint}
            error={error}
            optional={optional}
            count={showCount ? `${value.length}/${maxLength}` : undefined}
            className={className}
        >
            {rows ? (
                <textarea
                    id={id}
                    value={value}
                    rows={rows}
                    maxLength={maxLength}
                    placeholder={placeholder}
                    autoFocus={autoFocus}
                    aria-invalid={Boolean(error)}
                    onChange={(event) => onChange(event.target.value)}
                    className={cn(controlClass, 'field-sizing-content py-2')}
                />
            ) : (
                <Input
                    id={id}
                    value={value}
                    aria-invalid={Boolean(error)}
                    onChange={(event) => onChange(event.target.value)}
                    {...props}
                />
            )}
        </Field>
    );
}

export function CheckField({
    label,
    hint,
    checked,
    onChange,
    error,
}: {
    label: string;
    hint?: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
    error?: string;
}) {
    return (
        <div>
            <label className="flex items-start gap-2.5 text-sm">
                <input
                    type="checkbox"
                    checked={checked}
                    onChange={(event) => onChange(event.target.checked)}
                    className="mt-0.5 size-4 accent-primary"
                />
                <span>
                    <span className="font-medium">{label}</span>
                    {hint && (
                        <span className="block text-[13px] text-muted-foreground">
                            {hint}
                        </span>
                    )}
                </span>
            </label>
            <InputError message={error} />
        </div>
    );
}

/** The only save control of a form; stays in view while scrolling. */
export function SaveBar({
    isDirty,
    processing,
    label = 'Simpan perubahan',
    savedNote,
    cancelHref,
}: {
    isDirty: boolean;
    processing: boolean;
    label?: string;
    savedNote?: string | null;
    cancelHref?: string;
}) {
    return (
        <div className="sticky bottom-0 z-10 -mx-4 mt-auto -mb-4 flex items-center justify-between gap-3 border-t border-border bg-background px-4 py-3 md:-mx-6 md:-mb-5 md:px-6">
            <p role="status" className="text-[13px] text-muted-foreground">
                {isDirty ? (
                    <StatusDot tone="warning">Belum disimpan</StatusDot>
                ) : (
                    savedNote
                )}
            </p>
            <div className="flex gap-2">
                {cancelHref && (
                    <Button asChild variant="ghost">
                        <Link href={cancelHref}>Batal</Link>
                    </Button>
                )}
                <Button type="submit" disabled={processing}>
                    {processing && <Loader2 className="animate-spin" />}
                    {processing ? 'Menyimpan…' : label}
                </Button>
            </div>
        </div>
    );
}

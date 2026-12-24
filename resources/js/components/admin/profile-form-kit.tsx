import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { controlClass, panelClass, TIME_ZONE } from '@/lib/admin-ui';
import { cn } from '@/lib/utils';

export type ErrorMap = Record<string, string | undefined>;

export function moveItem<T>(items: T[], index: number, direction: -1 | 1): T[] {
    const target = index + direction;

    if (target < 0 || target >= items.length) {
        return items;
    }

    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];

    return next;
}

export function tabHasError(errorMap: ErrorMap, prefixes: string[]): boolean {
    return Object.keys(errorMap).some((key) =>
        prefixes.some(
            (prefix) => key === prefix || key.startsWith(`${prefix}.`),
        ),
    );
}

export function formatUpdatedAt(value: string | null): string | null {
    if (!value) {
        return null;
    }

    return new Date(value).toLocaleString('id-ID', {
        timeZone: TIME_ZONE,
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

/** Titled group of fields inside a profile form. */
export function FormSection({
    title,
    description,
    children,
}: {
    title: string;
    description?: string;
    children: ReactNode;
}) {
    return (
        <section className={cn(panelClass, 'p-4')}>
            <h2 className="text-sm font-semibold">{title}</h2>
            {description && (
                <p className="text-[13px] text-muted-foreground">
                    {description}
                </p>
            )}
            <div className="mt-3 grid gap-4">{children}</div>
        </section>
    );
}

/** Frame around a live preview drawn in the public portal's own style. */
export function PreviewFrame({
    path,
    children,
}: {
    path: string;
    children: ReactNode;
}) {
    return (
        <aside
            aria-label="Pratinjau portal"
            className="overflow-hidden rounded-lg border border-border lg:sticky lg:top-16 lg:self-start"
        >
            <p className="flex justify-between gap-2 border-b border-border bg-muted px-3 py-1.5 text-[13px] text-muted-foreground">
                <span>Pratinjau</span>
                <span className="truncate">{path}</span>
            </p>
            <div className="max-h-[calc(100vh-11rem)] overflow-y-auto bg-white text-sm leading-relaxed text-nila">
                {children}
            </div>
        </aside>
    );
}

export function RowActions({
    index,
    total,
    label,
    onMove,
    onRemove,
}: {
    index: number;
    total: number;
    label: string;
    onMove: (index: number, direction: -1 | 1) => void;
    onRemove: (index: number) => void;
}) {
    return (
        <div className="flex shrink-0 items-center gap-0.5">
            <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8 text-muted-foreground"
                aria-label={`Naikkan ${label}`}
                disabled={index === 0}
                onClick={() => onMove(index, -1)}
            >
                <ChevronUp className="size-4" />
            </Button>
            <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8 text-muted-foreground"
                aria-label={`Turunkan ${label}`}
                disabled={index === total - 1}
                onClick={() => onMove(index, 1)}
            >
                <ChevronDown className="size-4" />
            </Button>
            <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8 text-muted-foreground hover:text-destructive"
                aria-label={`Hapus ${label}`}
                onClick={() => onRemove(index)}
            >
                <Trash2 className="size-4" />
            </Button>
        </div>
    );
}

export function AddRowButton({
    onClick,
    children,
}: {
    onClick: () => void;
    children: ReactNode;
}) {
    return (
        <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClick}
            className="justify-self-start"
        >
            <Plus />
            {children}
        </Button>
    );
}

export function TextListEditor({
    items,
    onChange,
    itemLabel,
    placeholder,
    addLabel,
    multiline = false,
    numbered = false,
    idPrefix,
    errorMap,
    errorPrefix,
    listError,
}: {
    items: string[];
    onChange: (items: string[]) => void;
    itemLabel: string;
    placeholder: string;
    addLabel: string;
    multiline?: boolean;
    numbered?: boolean;
    idPrefix: string;
    errorMap: ErrorMap;
    errorPrefix: string;
    listError?: string;
}) {
    const replace = (index: number, value: string) => {
        onChange(items.map((item, i) => (i === index ? value : item)));
    };

    return (
        <div className="grid gap-2">
            {items.map((item, index) => {
                const error = errorMap[`${errorPrefix}.${index}`];
                const fieldId = `${idPrefix}-${index}`;

                return (
                    <div key={index} className="flex items-start gap-2">
                        {numbered && (
                            <span className="w-5 shrink-0 pt-2 text-right text-sm font-semibold text-primary tabular-nums">
                                {index + 1}
                            </span>
                        )}
                        <div className="min-w-0 flex-1">
                            {multiline ? (
                                <textarea
                                    id={fieldId}
                                    value={item}
                                    onChange={(event) =>
                                        replace(index, event.target.value)
                                    }
                                    rows={2}
                                    placeholder={placeholder}
                                    aria-label={`${itemLabel} ${index + 1}`}
                                    aria-invalid={Boolean(error)}
                                    className={cn(
                                        controlClass,
                                        'field-sizing-content py-2',
                                    )}
                                />
                            ) : (
                                <Input
                                    id={fieldId}
                                    value={item}
                                    onChange={(event) =>
                                        replace(index, event.target.value)
                                    }
                                    placeholder={placeholder}
                                    aria-label={`${itemLabel} ${index + 1}`}
                                    aria-invalid={Boolean(error)}
                                />
                            )}
                            <InputError message={error} />
                        </div>
                        <RowActions
                            index={index}
                            total={items.length}
                            label={`${itemLabel.toLowerCase()} ${index + 1}`}
                            onMove={(i, direction) =>
                                onChange(moveItem(items, i, direction))
                            }
                            onRemove={(i) =>
                                onChange(items.filter((_, j) => j !== i))
                            }
                        />
                    </div>
                );
            })}

            <InputError message={listError} />

            <AddRowButton
                onClick={() => {
                    onChange([...items, '']);
                    requestAnimationFrame(() => {
                        document
                            .getElementById(`${idPrefix}-${items.length}`)
                            ?.focus();
                    });
                }}
            >
                {addLabel}
            </AddRowButton>
        </div>
    );
}

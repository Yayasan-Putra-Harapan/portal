import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export type ErrorMap = Record<string, string | undefined>;

export const textareaClass =
    'field-sizing-content min-h-20 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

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
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export function PanelHeader({
    icon: Icon,
    title,
    description,
}: {
    icon: LucideIcon;
    title: string;
    description: string;
}) {
    return (
        <div className="flex items-start gap-3 border-b border-hairline pb-5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-primary">
                <Icon className="size-4.5" />
            </span>
            <div className="min-w-0">
                <h2 className="font-display text-xl tracking-tight text-heading">
                    {title}
                </h2>
                <p className="mt-0.5 text-sm text-subtle">{description}</p>
            </div>
        </div>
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
                className="size-8 text-subtle hover:text-heading"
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
                className="size-8 text-subtle hover:text-heading"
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
                className="size-8 text-subtle hover:bg-destructive/10 hover:text-destructive"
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
        <button
            type="button"
            onClick={onClick}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-hairline px-4 py-2.5 text-sm font-medium text-subtle transition-colors outline-none hover:border-primary/40 hover:bg-accent/50 hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/30"
        >
            <Plus className="size-4" />
            {children}
        </button>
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
    bullet = false,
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
    bullet?: boolean;
    idPrefix: string;
    errorMap: ErrorMap;
    errorPrefix: string;
    listError?: string;
}) {
    const replace = (index: number, value: string) => {
        onChange(items.map((item, i) => (i === index ? value : item)));
    };

    return (
        <div className="space-y-3">
            {items.map((item, index) => {
                const error = errorMap[`${errorPrefix}.${index}`];
                const fieldId = `${idPrefix}-${index}`;

                return (
                    <div
                        key={index}
                        className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-2"
                    >
                        <div className="flex min-w-0 flex-1 items-start gap-2">
                            {numbered && (
                                <span className="mt-2 flex size-6 shrink-0 items-center justify-center rounded-full bg-surface-muted text-xs font-semibold text-primary tabular-nums">
                                    {index + 1}
                                </span>
                            )}
                            {bullet && (
                                <span
                                    aria-hidden="true"
                                    className="mt-4 size-1.5 shrink-0 rounded-full bg-primary"
                                />
                            )}
                            <div className="min-w-0 flex-1">
                                {multiline ? (
                                    <textarea
                                        id={fieldId}
                                        value={item}
                                        onChange={(event) =>
                                            replace(index, event.target.value)
                                        }
                                        rows={3}
                                        placeholder={placeholder}
                                        aria-label={`${itemLabel} ${index + 1}`}
                                        aria-invalid={Boolean(error)}
                                        className={cn(
                                            textareaClass,
                                            error && 'border-destructive',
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
                        </div>
                        <div className="flex shrink-0 justify-end">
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

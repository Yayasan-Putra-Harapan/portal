import { Head, useForm } from '@inertiajs/react';
import type { SetDataAction } from '@inertiajs/react';
import {
    AlertCircle,
    BookOpen,
    Building2,
    Check,
    ExternalLink,
    Eye,
    Gem,
    Loader2,
    Save,
    Target,
    Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { FormEvent, KeyboardEvent } from 'react';
import { useRef, useState } from 'react';
import {
    AddRowButton,
    formatUpdatedAt,
    moveItem,
    PanelHeader,
    RowActions,
    tabHasError,
    TextListEditor,
    textareaClass,
} from '@/components/admin/profile-form-kit';
import type { ErrorMap } from '@/components/admin/profile-form-kit';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import {
    edit as tentangEdit,
    update as tentangUpdate,
} from '@/routes/admin/profil/tentang';
import { profil as publicProfil } from '@/routes/public';

type ValueItem = { title: string; description: string };
type BoardMember = { name: string; role: string };

type ProfileContent = {
    heading: string;
    intro_paragraphs: string[];
    vision: string;
    missions: string[];
    values: ValueItem[];
    board_members: BoardMember[];
    facilities_intro: string | null;
    facilities: string[];
};

type TabKey = 'pembuka' | 'visi-misi' | 'nilai' | 'pengurus' | 'fasilitas';

type TabDef = {
    key: TabKey;
    label: string;
    icon: LucideIcon;
    prefixes: string[];
};

const tabs: TabDef[] = [
    {
        key: 'pembuka',
        label: 'Pembuka',
        icon: BookOpen,
        prefixes: ['heading', 'intro_paragraphs'],
    },
    {
        key: 'visi-misi',
        label: 'Visi & Misi',
        icon: Target,
        prefixes: ['vision', 'missions'],
    },
    { key: 'nilai', label: 'Nilai', icon: Gem, prefixes: ['values'] },
    {
        key: 'pengurus',
        label: 'Pengurus',
        icon: Users,
        prefixes: ['board_members'],
    },
    {
        key: 'fasilitas',
        label: 'Fasilitas',
        icon: Building2,
        prefixes: ['facilities_intro', 'facilities'],
    },
];

export default function TentangYayasan({
    profile,
    updated_at,
    tab,
}: {
    profile: ProfileContent;
    updated_at: string | null;
    tab: TabKey;
}) {
    const [activeTab, setActiveTab] = useState<TabKey>(tab);
    const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

    const { data, setData, put, processing, errors, isDirty } =
        useForm<ProfileContent>(profile);

    const errorMap = errors as unknown as ErrorMap;
    const updatedLabel = formatUpdatedAt(updated_at);

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        put(tentangUpdate.url({ query: { tab: activeTab } }), {
            preserveScroll: true,
            onError: (serverErrors) => {
                const serverMap = serverErrors as unknown as ErrorMap;
                const first = tabs.find((item) =>
                    tabHasError(serverMap, item.prefixes),
                );

                if (first) {
                    setActiveTab(first.key);
                }
            },
        });
    };

    const handleTabKeyDown = (
        event: KeyboardEvent<HTMLButtonElement>,
        index: number,
    ) => {
        let next = index;

        if (event.key === 'ArrowRight') {
            next = (index + 1) % tabs.length;
        } else if (event.key === 'ArrowLeft') {
            next = (index - 1 + tabs.length) % tabs.length;
        } else if (event.key === 'Home') {
            next = 0;
        } else if (event.key === 'End') {
            next = tabs.length - 1;
        } else {
            return;
        }

        event.preventDefault();
        setActiveTab(tabs[next].key);
        tabRefs.current[next]?.focus();
    };

    const countFor = (key: TabKey): number => {
        if (key === 'pembuka') {
            return data.intro_paragraphs.length;
        }

        if (key === 'visi-misi') {
            return data.missions.length;
        }

        if (key === 'nilai') {
            return data.values.length;
        }

        if (key === 'pengurus') {
            return data.board_members.length;
        }

        return data.facilities.length;
    };

    return (
        <>
            <Head title="Tentang Yayasan" />

            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1.5">
                        <p className="text-sm font-medium text-subtle">
                            Profil Yayasan
                        </p>
                        <h1 className="font-display text-3xl tracking-tight text-heading">
                            Tentang Yayasan
                        </h1>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-subtle">
                            <p className="max-w-2xl">
                                Kelola isi halaman profil yang tampil di portal
                                publik.
                            </p>
                            {updatedLabel && (
                                <span className="text-xs">
                                    Diperbarui {updatedLabel}
                                </span>
                            )}
                            {isDirty && (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-400">
                                    <span
                                        aria-hidden="true"
                                        className="size-1.5 rounded-full bg-current"
                                    />
                                    Belum disimpan
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button asChild variant="outline">
                            <a
                                href={publicProfil().url}
                                target="_blank"
                                rel="noreferrer"
                            >
                                <ExternalLink />
                                Lihat halaman
                            </a>
                        </Button>
                        <Button
                            type="submit"
                            form="tentang-form"
                            disabled={processing}
                        >
                            {processing ? (
                                <Loader2 className="animate-spin" />
                            ) : (
                                <Save />
                            )}
                            {processing ? 'Menyimpan…' : 'Simpan perubahan'}
                        </Button>
                    </div>
                </div>

                <div className="rounded-xl border border-hairline bg-surface p-1.5">
                    <div
                        role="tablist"
                        aria-label="Bagian halaman Tentang Yayasan"
                        className="flex gap-1 overflow-x-auto"
                    >
                        {tabs.map((item, index) => {
                            const active = item.key === activeTab;
                            const invalid = tabHasError(
                                errorMap,
                                item.prefixes,
                            );

                            return (
                                <button
                                    key={item.key}
                                    ref={(node) => {
                                        tabRefs.current[index] = node;
                                    }}
                                    type="button"
                                    role="tab"
                                    id={`tab-${item.key}`}
                                    aria-selected={active}
                                    aria-controls={`panel-${item.key}`}
                                    tabIndex={active ? 0 : -1}
                                    onClick={() => setActiveTab(item.key)}
                                    onKeyDown={(event) =>
                                        handleTabKeyDown(event, index)
                                    }
                                    className={cn(
                                        'inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
                                        active
                                            ? 'bg-primary text-primary-foreground shadow-sm'
                                            : 'text-subtle hover:bg-surface-muted hover:text-heading',
                                    )}
                                >
                                    <item.icon className="size-4" />
                                    {item.label}
                                    <span
                                        className={cn(
                                            'rounded-full px-1.5 py-0.5 text-[0.7rem] leading-none font-semibold tabular-nums',
                                            active
                                                ? 'bg-primary-foreground/20 text-primary-foreground'
                                                : 'bg-surface-muted text-subtle',
                                        )}
                                    >
                                        {countFor(item.key)}
                                    </span>
                                    {invalid && (
                                        <AlertCircle
                                            className="size-3.5 text-destructive"
                                            aria-label="Ada isian yang perlu diperbaiki"
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>

                <form
                    id="tentang-form"
                    onSubmit={submit}
                    className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]"
                >
                    <div className="min-w-0">
                        <div
                            id={`panel-${activeTab}`}
                            role="tabpanel"
                            aria-labelledby={`tab-${activeTab}`}
                            className="rounded-xl border border-hairline bg-surface p-5 md:p-6"
                        >
                            {activeTab === 'pembuka' && (
                                <PembukaPanel
                                    data={data}
                                    setData={setData}
                                    errorMap={errorMap}
                                />
                            )}
                            {activeTab === 'visi-misi' && (
                                <VisiMisiPanel
                                    data={data}
                                    setData={setData}
                                    errorMap={errorMap}
                                />
                            )}
                            {activeTab === 'nilai' && (
                                <NilaiPanel
                                    data={data}
                                    setData={setData}
                                    errorMap={errorMap}
                                />
                            )}
                            {activeTab === 'pengurus' && (
                                <PengurusPanel
                                    data={data}
                                    setData={setData}
                                    errorMap={errorMap}
                                />
                            )}
                            {activeTab === 'fasilitas' && (
                                <FasilitasPanel
                                    data={data}
                                    setData={setData}
                                    errorMap={errorMap}
                                />
                            )}
                        </div>
                    </div>

                    <aside className="lg:sticky lg:top-6 lg:self-start">
                        <Preview tab={activeTab} content={data} />
                    </aside>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-4 lg:col-span-2">
                        <p className="inline-flex items-center gap-1.5 text-xs text-subtle">
                            {isDirty ? (
                                <>
                                    <span
                                        aria-hidden="true"
                                        className="size-1.5 rounded-full bg-amber-500"
                                    />
                                    Ada perubahan yang belum disimpan.
                                </>
                            ) : (
                                <>
                                    <Check className="size-3.5 text-emerald-500" />
                                    Semua perubahan sudah tersimpan.
                                </>
                            )}
                        </p>
                        <Button type="submit" disabled={processing}>
                            {processing ? (
                                <Loader2 className="animate-spin" />
                            ) : (
                                <Save />
                            )}
                            {processing ? 'Menyimpan…' : 'Simpan perubahan'}
                        </Button>
                    </div>
                </form>
            </div>
        </>
    );
}

TentangYayasan.layout = {
    breadcrumbs: [{ title: 'Tentang Yayasan', href: tentangEdit() }],
};

type PanelProps = {
    data: ProfileContent;
    setData: SetDataAction<ProfileContent>;
    errorMap: ErrorMap;
};

function PembukaPanel({ data, setData, errorMap }: PanelProps) {
    return (
        <div className="space-y-6">
            <PanelHeader
                icon={BookOpen}
                title="Pembuka"
                description="Judul dan paragraf yang membuka halaman Tentang Yayasan."
            />

            <div className="grid gap-2">
                <Label htmlFor="heading">Judul bagian</Label>
                <Input
                    id="heading"
                    value={data.heading}
                    onChange={(event) => setData('heading', event.target.value)}
                    placeholder="Berawal dari satu lingkaran pembinaan."
                    aria-invalid={Boolean(errorMap.heading)}
                    maxLength={150}
                />
                <InputError message={errorMap.heading} />
            </div>

            <div className="space-y-3">
                <div>
                    <Label>Paragraf pembuka</Label>
                    <p className="mt-1 text-xs text-subtle">
                        Tampil di sebelah kanan judul pada portal publik.
                    </p>
                </div>
                <TextListEditor
                    items={data.intro_paragraphs}
                    onChange={(items) => setData('intro_paragraphs', items)}
                    itemLabel="Paragraf"
                    placeholder="Tulis satu paragraf pembuka…"
                    addLabel="Tambah paragraf"
                    multiline
                    idPrefix="intro-paragraph"
                    errorMap={errorMap}
                    errorPrefix="intro_paragraphs"
                    listError={errorMap.intro_paragraphs}
                />
            </div>
        </div>
    );
}

function VisiMisiPanel({ data, setData, errorMap }: PanelProps) {
    return (
        <div className="space-y-6">
            <PanelHeader
                icon={Target}
                title="Visi & Misi"
                description="Arah lembaga dan langkah yang dijalankan untuk mencapainya."
            />

            <div className="grid gap-2">
                <Label htmlFor="vision">Visi</Label>
                <textarea
                    id="vision"
                    value={data.vision}
                    onChange={(event) => setData('vision', event.target.value)}
                    rows={3}
                    maxLength={600}
                    placeholder="Menjadi lembaga pendidikan Islam yang…"
                    aria-invalid={Boolean(errorMap.vision)}
                    className={cn(
                        textareaClass,
                        errorMap.vision && 'border-destructive',
                    )}
                />
                <div className="flex justify-between text-xs text-subtle">
                    <span>
                        Tampil sebagai pernyataan besar di bagian hijau.
                    </span>
                    <span>{data.vision.length}/600</span>
                </div>
                <InputError message={errorMap.vision} />
            </div>

            <div className="space-y-3">
                <div>
                    <Label>Misi</Label>
                    <p className="mt-1 text-xs text-subtle">
                        Ditampilkan berurutan dengan nomor.
                    </p>
                </div>
                <TextListEditor
                    items={data.missions}
                    onChange={(items) => setData('missions', items)}
                    itemLabel="Misi"
                    placeholder="Tulis satu butir misi…"
                    addLabel="Tambah misi"
                    multiline
                    numbered
                    idPrefix="mission"
                    errorMap={errorMap}
                    errorPrefix="missions"
                    listError={errorMap.missions}
                />
            </div>
        </div>
    );
}

function NilaiPanel({ data, setData, errorMap }: PanelProps) {
    const update = (index: number, patch: Partial<ValueItem>) => {
        setData(
            'values',
            data.values.map((item, i) =>
                i === index ? { ...item, ...patch } : item,
            ),
        );
    };

    return (
        <div className="space-y-6">
            <PanelHeader
                icon={Gem}
                title="Nilai"
                description="Nilai-nilai yang dijaga setiap hari di seluruh jenjang."
            />

            <div className="space-y-3">
                {data.values.map((value, index) => (
                    <div
                        key={index}
                        className="rounded-xl border border-hairline bg-surface-muted/40 p-4"
                    >
                        <div className="mb-3 flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-subtle">
                                Nilai {index + 1}
                            </span>
                            <RowActions
                                index={index}
                                total={data.values.length}
                                label={`nilai ${value.title || index + 1}`}
                                onMove={(i, direction) =>
                                    setData(
                                        'values',
                                        moveItem(data.values, i, direction),
                                    )
                                }
                                onRemove={(i) =>
                                    setData(
                                        'values',
                                        data.values.filter((_, j) => j !== i),
                                    )
                                }
                            />
                        </div>
                        <div className="grid gap-3">
                            <div className="grid gap-2">
                                <Label htmlFor={`value-title-${index}`}>
                                    Nama nilai
                                </Label>
                                <Input
                                    id={`value-title-${index}`}
                                    value={value.title}
                                    onChange={(event) =>
                                        update(index, {
                                            title: event.target.value,
                                        })
                                    }
                                    placeholder="Bertaqwa"
                                    maxLength={80}
                                    aria-invalid={Boolean(
                                        errorMap[`values.${index}.title`],
                                    )}
                                />
                                <InputError
                                    message={errorMap[`values.${index}.title`]}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor={`value-description-${index}`}>
                                    Penjelasan singkat
                                </Label>
                                <textarea
                                    id={`value-description-${index}`}
                                    value={value.description}
                                    onChange={(event) =>
                                        update(index, {
                                            description: event.target.value,
                                        })
                                    }
                                    rows={2}
                                    maxLength={400}
                                    placeholder="Ibadah dan adab dibiasakan setiap hari…"
                                    aria-invalid={Boolean(
                                        errorMap[`values.${index}.description`],
                                    )}
                                    className={cn(
                                        textareaClass,
                                        errorMap[
                                            `values.${index}.description`
                                        ] && 'border-destructive',
                                    )}
                                />
                                <InputError
                                    message={
                                        errorMap[`values.${index}.description`]
                                    }
                                />
                            </div>
                        </div>
                    </div>
                ))}

                <InputError message={errorMap.values} />

                <AddRowButton
                    onClick={() =>
                        setData('values', [
                            ...data.values,
                            { title: '', description: '' },
                        ])
                    }
                >
                    Tambah nilai
                </AddRowButton>
            </div>
        </div>
    );
}

function PengurusPanel({ data, setData, errorMap }: PanelProps) {
    const update = (index: number, patch: Partial<BoardMember>) => {
        setData(
            'board_members',
            data.board_members.map((item, i) =>
                i === index ? { ...item, ...patch } : item,
            ),
        );
    };

    return (
        <div className="space-y-6">
            <PanelHeader
                icon={Users}
                title="Pengurus Yayasan"
                description="Nama dan jabatan pengurus yang tampil di halaman profil."
            />

            <div className="space-y-3">
                {data.board_members.map((member, index) => (
                    <div
                        key={index}
                        className="rounded-xl border border-hairline bg-surface-muted/40 p-4"
                    >
                        <div className="mb-3 flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-subtle">
                                Pengurus {index + 1}
                            </span>
                            <RowActions
                                index={index}
                                total={data.board_members.length}
                                label={`pengurus ${member.name || index + 1}`}
                                onMove={(i, direction) =>
                                    setData(
                                        'board_members',
                                        moveItem(
                                            data.board_members,
                                            i,
                                            direction,
                                        ),
                                    )
                                }
                                onRemove={(i) =>
                                    setData(
                                        'board_members',
                                        data.board_members.filter(
                                            (_, j) => j !== i,
                                        ),
                                    )
                                }
                            />
                        </div>
                        <div className="grid gap-3 sm:grid-cols-[1.3fr_1fr]">
                            <div className="grid gap-2">
                                <Label htmlFor={`member-name-${index}`}>
                                    Nama
                                </Label>
                                <Input
                                    id={`member-name-${index}`}
                                    value={member.name}
                                    onChange={(event) =>
                                        update(index, {
                                            name: event.target.value,
                                        })
                                    }
                                    placeholder="KH. Ahmad Fauzi"
                                    maxLength={150}
                                    aria-invalid={Boolean(
                                        errorMap[`board_members.${index}.name`],
                                    )}
                                />
                                <InputError
                                    message={
                                        errorMap[`board_members.${index}.name`]
                                    }
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor={`member-role-${index}`}>
                                    Jabatan
                                </Label>
                                <Input
                                    id={`member-role-${index}`}
                                    value={member.role}
                                    onChange={(event) =>
                                        update(index, {
                                            role: event.target.value,
                                        })
                                    }
                                    placeholder="Ketua yayasan"
                                    maxLength={150}
                                    aria-invalid={Boolean(
                                        errorMap[`board_members.${index}.role`],
                                    )}
                                />
                                <InputError
                                    message={
                                        errorMap[`board_members.${index}.role`]
                                    }
                                />
                            </div>
                        </div>
                    </div>
                ))}

                <InputError message={errorMap.board_members} />

                <AddRowButton
                    onClick={() =>
                        setData('board_members', [
                            ...data.board_members,
                            { name: '', role: '' },
                        ])
                    }
                >
                    Tambah pengurus
                </AddRowButton>
            </div>
        </div>
    );
}

function FasilitasPanel({ data, setData, errorMap }: PanelProps) {
    return (
        <div className="space-y-6">
            <PanelHeader
                icon={Building2}
                title="Fasilitas Bersama"
                description="Sarana yang dipakai bersama antarjenjang."
            />

            <div className="grid gap-2">
                <Label htmlFor="facilities_intro">Pengantar fasilitas</Label>
                <textarea
                    id="facilities_intro"
                    value={data.facilities_intro ?? ''}
                    onChange={(event) =>
                        setData('facilities_intro', event.target.value)
                    }
                    rows={3}
                    maxLength={600}
                    placeholder="Sarana dipakai bergantian antarjenjang dan dirawat bersama…"
                    aria-invalid={Boolean(errorMap.facilities_intro)}
                    className={cn(
                        textareaClass,
                        errorMap.facilities_intro && 'border-destructive',
                    )}
                />
                <div className="flex justify-between text-xs text-subtle">
                    <span>Opsional.</span>
                    <span>{(data.facilities_intro ?? '').length}/600</span>
                </div>
                <InputError message={errorMap.facilities_intro} />
            </div>

            <div className="space-y-3">
                <div>
                    <Label>Daftar fasilitas</Label>
                    <p className="mt-1 text-xs text-subtle">
                        Ditampilkan sebagai daftar butir.
                    </p>
                </div>
                <TextListEditor
                    items={data.facilities}
                    onChange={(items) => setData('facilities', items)}
                    itemLabel="Fasilitas"
                    placeholder="Masjid dan aula serbaguna"
                    addLabel="Tambah fasilitas"
                    bullet
                    idPrefix="facility"
                    errorMap={errorMap}
                    errorPrefix="facilities"
                    listError={errorMap.facilities}
                />
            </div>
        </div>
    );
}

function Preview({ tab, content }: { tab: TabKey; content: ProfileContent }) {
    return (
        <div className="overflow-hidden rounded-xl border border-hairline bg-surface">
            <div className="flex items-center justify-between gap-2 border-b border-hairline px-4 py-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-subtle">
                    <Eye className="size-3.5" />
                    Pratinjau portal
                </span>
                <span className="text-xs text-subtle">/profil</span>
            </div>

            <div className="portal max-h-[calc(100vh-14rem)] overflow-y-auto">
                {tab === 'pembuka' && (
                    <div className="grid gap-4 bg-bone p-6 text-ink">
                        <h3 className="font-display text-2xl leading-tight tracking-tight">
                            {content.heading.trim() ||
                                'Judul bagian akan tampil di sini.'}
                        </h3>
                        <div className="space-y-3 text-sm leading-relaxed text-ink/75">
                            {content.intro_paragraphs
                                .filter((paragraph) => paragraph.trim() !== '')
                                .map((paragraph, index) => (
                                    <p key={index}>{paragraph}</p>
                                ))}
                        </div>
                    </div>
                )}

                {tab === 'visi-misi' && (
                    <div className="grid gap-6 bg-forest p-6 text-bone">
                        <div>
                            <h3 className="font-display text-lg leading-tight tracking-tight">
                                Visi
                            </h3>
                            <p className="mt-2 font-display text-lg leading-snug tracking-tight">
                                {content.vision.trim() ||
                                    'Pernyataan visi akan tampil di sini.'}
                            </p>
                        </div>
                        <div>
                            <h3 className="font-display text-lg leading-tight tracking-tight">
                                Misi
                            </h3>
                            <ol className="mt-3 space-y-2.5">
                                {content.missions.map((item, index) => (
                                    <li
                                        key={index}
                                        className="grid grid-cols-[20px_1fr] gap-2 text-xs leading-relaxed text-bone/75"
                                    >
                                        <span className="font-display text-sm leading-none text-brass">
                                            {index + 1}
                                        </span>
                                        {item.trim() || '—'}
                                    </li>
                                ))}
                            </ol>
                        </div>
                    </div>
                )}

                {tab === 'nilai' && (
                    <div className="bg-paper p-6 text-ink">
                        <h3 className="font-display text-xl leading-tight tracking-tight">
                            Nilai yang dijaga setiap hari.
                        </h3>
                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                            {content.values.map((value, index) => (
                                <div key={index}>
                                    <p className="font-display text-lg leading-tight tracking-tight text-forest">
                                        {value.title.trim() || '—'}
                                    </p>
                                    <p className="mt-1.5 text-xs leading-relaxed text-ink/70">
                                        {value.description}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {tab === 'pengurus' && (
                    <div className="bg-bone p-6 text-ink">
                        <h3 className="font-display text-xl leading-tight tracking-tight">
                            Pengurus yayasan.
                        </h3>
                        <ul className="mt-4 space-y-2.5">
                            {content.board_members.map((person, index) => (
                                <li
                                    key={index}
                                    className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-sm"
                                >
                                    <span className="font-medium">
                                        {person.name.trim() || '—'}
                                    </span>
                                    <span className="text-xs text-ink/55">
                                        {person.role}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {tab === 'fasilitas' && (
                    <div className="bg-paper p-6 text-ink">
                        <h3 className="font-display text-xl leading-tight tracking-tight">
                            Fasilitas bersama.
                        </h3>
                        {content.facilities_intro && (
                            <p className="mt-2 text-xs leading-relaxed text-ink/65">
                                {content.facilities_intro}
                            </p>
                        )}
                        <ul className="mt-4 grid gap-2 text-xs text-ink/75">
                            {content.facilities.map((item, index) => (
                                <li key={index} className="flex gap-2">
                                    <span
                                        aria-hidden="true"
                                        className="mt-1.5 size-1 shrink-0 bg-brass"
                                    />
                                    {item.trim() || '—'}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        </div>
    );
}

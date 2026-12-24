import { Head, useForm } from '@inertiajs/react';
import type { SetDataAction } from '@inertiajs/react';
import { ExternalLink } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import {
    AdminPage,
    Field,
    PageHeader,
    SaveBar,
    TabStrip,
    TextField,
} from '@/components/admin/kit';
import {
    AddRowButton,
    FormSection,
    formatUpdatedAt,
    moveItem,
    PreviewFrame,
    RowActions,
    tabHasError,
    TextListEditor,
} from '@/components/admin/profile-form-kit';
import type { ErrorMap } from '@/components/admin/profile-form-kit';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { controlClass } from '@/lib/admin-ui';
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
    prefixes: string[];
};

const tabs: TabDef[] = [
    {
        key: 'pembuka',
        label: 'Pembuka',
        prefixes: ['heading', 'intro_paragraphs'],
    },
    {
        key: 'visi-misi',
        label: 'Visi & Misi',
        prefixes: ['vision', 'missions'],
    },
    { key: 'nilai', label: 'Nilai', prefixes: ['values'] },
    {
        key: 'pengurus',
        label: 'Pengurus',
        prefixes: ['board_members'],
    },
    {
        key: 'fasilitas',
        label: 'Fasilitas',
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

    const counts: Record<TabKey, number> = {
        pembuka: data.intro_paragraphs.length,
        'visi-misi': data.missions.length,
        nilai: data.values.length,
        pengurus: data.board_members.length,
        fasilitas: data.facilities.length,
    };

    const panels: Record<TabKey, typeof PembukaPanel> = {
        pembuka: PembukaPanel,
        'visi-misi': VisiMisiPanel,
        nilai: NilaiPanel,
        pengurus: PengurusPanel,
        fasilitas: FasilitasPanel,
    };
    const ActivePanel = panels[activeTab];

    return (
        <>
            <Head title="Tentang Yayasan" />

            <AdminPage>
                <PageHeader title="Tentang Yayasan">
                    <Button asChild variant="outline" size="sm">
                        <a
                            href={publicProfil().url}
                            target="_blank"
                            rel="noreferrer"
                        >
                            Lihat halaman
                            <ExternalLink />
                        </a>
                    </Button>
                </PageHeader>

                <TabStrip
                    label="Bagian halaman Tentang Yayasan"
                    items={tabs.map((item) => ({
                        key: item.key,
                        label: item.label,
                        count: counts[item.key],
                        invalid: tabHasError(errorMap, item.prefixes),
                    }))}
                    active={activeTab}
                    onChange={(key) => setActiveTab(key as TabKey)}
                />

                <form onSubmit={submit} className="flex flex-1 flex-col gap-4">
                    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
                        <div
                            id={`panel-${activeTab}`}
                            role="tabpanel"
                            aria-labelledby={`tab-${activeTab}`}
                            className="grid content-start gap-4"
                        >
                            <ActivePanel
                                data={data}
                                setData={setData}
                                errorMap={errorMap}
                            />
                        </div>
                        <Preview tab={activeTab} content={data} />
                    </div>

                    <SaveBar
                        isDirty={isDirty}
                        processing={processing}
                        savedNote={
                            updatedLabel &&
                            `Terakhir diperbarui ${updatedLabel}`
                        }
                    />
                </form>
            </AdminPage>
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
        <>
            <TextField
                id="heading"
                label="Judul"
                value={data.heading}
                onChange={(value) => setData('heading', value)}
                placeholder="Berawal dari satu lingkaran pembinaan."
                maxLength={150}
                error={errorMap.heading}
            />
            <Field label="Paragraf pembuka">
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
            </Field>
        </>
    );
}

function VisiMisiPanel({ data, setData, errorMap }: PanelProps) {
    return (
        <>
            <TextField
                id="vision"
                label="Visi"
                rows={3}
                maxLength={600}
                showCount
                value={data.vision}
                onChange={(value) => setData('vision', value)}
                placeholder="Menjadi lembaga pendidikan Islam yang…"
                error={errorMap.vision}
            />
            <Field label="Misi">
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
            </Field>
        </>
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
        <FormSection
            title="Nilai yang dijaga"
            description="Nama nilai dan penjelasan singkatnya."
        >
            {data.values.map((value, index) => {
                const titleError = errorMap[`values.${index}.title`];
                const descriptionError =
                    errorMap[`values.${index}.description`];

                return (
                    <div
                        key={index}
                        className="flex items-start gap-2 max-sm:border-b max-sm:border-border max-sm:pb-4"
                    >
                        <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[12rem_1fr]">
                            <div>
                                <Input
                                    value={value.title}
                                    onChange={(event) =>
                                        update(index, {
                                            title: event.target.value,
                                        })
                                    }
                                    placeholder="Bertaqwa"
                                    maxLength={80}
                                    aria-label={`Nama nilai ${index + 1}`}
                                    aria-invalid={Boolean(titleError)}
                                />
                                <InputError message={titleError} />
                            </div>
                            <div>
                                <textarea
                                    value={value.description}
                                    onChange={(event) =>
                                        update(index, {
                                            description: event.target.value,
                                        })
                                    }
                                    rows={1}
                                    maxLength={400}
                                    placeholder="Ibadah dan adab dibiasakan setiap hari…"
                                    aria-label={`Penjelasan nilai ${index + 1}`}
                                    aria-invalid={Boolean(descriptionError)}
                                    className={cn(
                                        controlClass,
                                        'field-sizing-content min-h-9 py-1.5',
                                    )}
                                />
                                <InputError message={descriptionError} />
                            </div>
                        </div>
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
                );
            })}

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
        </FormSection>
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
        <FormSection
            title="Pengurus yayasan"
            description="Nama dan jabatan, sesuai urutan tampil."
        >
            {data.board_members.map((member, index) => {
                const nameError = errorMap[`board_members.${index}.name`];
                const roleError = errorMap[`board_members.${index}.role`];

                return (
                    <div
                        key={index}
                        className="flex items-start gap-2 max-sm:border-b max-sm:border-border max-sm:pb-4"
                    >
                        <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[1.3fr_1fr]">
                            <div>
                                <Input
                                    value={member.name}
                                    onChange={(event) =>
                                        update(index, {
                                            name: event.target.value,
                                        })
                                    }
                                    placeholder="Nama lengkap dan gelar"
                                    maxLength={150}
                                    aria-label={`Nama pengurus ${index + 1}`}
                                    aria-invalid={Boolean(nameError)}
                                />
                                <InputError message={nameError} />
                            </div>
                            <div>
                                <Input
                                    value={member.role}
                                    onChange={(event) =>
                                        update(index, {
                                            role: event.target.value,
                                        })
                                    }
                                    placeholder="Jabatan"
                                    maxLength={150}
                                    aria-label={`Jabatan pengurus ${index + 1}`}
                                    aria-invalid={Boolean(roleError)}
                                />
                                <InputError message={roleError} />
                            </div>
                        </div>
                        <RowActions
                            index={index}
                            total={data.board_members.length}
                            label={`pengurus ${member.name || index + 1}`}
                            onMove={(i, direction) =>
                                setData(
                                    'board_members',
                                    moveItem(data.board_members, i, direction),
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
                );
            })}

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
        </FormSection>
    );
}

function FasilitasPanel({ data, setData, errorMap }: PanelProps) {
    return (
        <>
            <TextField
                id="facilities_intro"
                label="Pengantar fasilitas"
                optional
                rows={2}
                maxLength={600}
                showCount
                value={data.facilities_intro ?? ''}
                onChange={(value) => setData('facilities_intro', value)}
                placeholder="Sarana dipakai bergantian antarjenjang dan dirawat bersama…"
                error={errorMap.facilities_intro}
            />
            <Field label="Daftar fasilitas">
                <TextListEditor
                    items={data.facilities}
                    onChange={(items) => setData('facilities', items)}
                    itemLabel="Fasilitas"
                    placeholder="Masjid dan aula serbaguna"
                    addLabel="Tambah fasilitas"
                    idPrefix="facility"
                    errorMap={errorMap}
                    errorPrefix="facilities"
                    listError={errorMap.facilities}
                />
            </Field>
        </>
    );
}

function Preview({ tab, content }: { tab: TabKey; content: ProfileContent }) {
    return (
        <PreviewFrame path={publicProfil().url}>
            {tab === 'pembuka' && (
                <>
                    <h3 className="bg-laut p-5 font-kufi text-2xl leading-tight font-bold text-white">
                        {content.heading.trim() || 'Judul tampil di sini.'}
                    </h3>
                    <div className="space-y-3 p-5">
                        {content.intro_paragraphs
                            .filter((paragraph) => paragraph.trim() !== '')
                            .map((paragraph, index) => (
                                <p key={index}>{paragraph}</p>
                            ))}
                    </div>
                </>
            )}

            {tab === 'visi-misi' && (
                <>
                    <div className="bg-nila p-5 text-white">
                        <h3 className="font-kufi font-bold text-kunyit">
                            Visi
                        </h3>
                        <p className="mt-2 font-kufi text-lg leading-snug font-bold">
                            {content.vision.trim() ||
                                'Pernyataan visi tampil di sini.'}
                        </p>
                    </div>
                    <div className="p-5">
                        <h3 className="font-kufi text-lg font-bold">Misi</h3>
                        <ol className="mt-2 list-decimal space-y-2 pl-5 marker:font-bold marker:text-laut">
                            {content.missions.map((item, index) => (
                                <li key={index}>{item.trim() || '—'}</li>
                            ))}
                        </ol>
                    </div>
                </>
            )}

            {tab === 'nilai' && (
                <dl className="space-y-4 p-5">
                    {content.values.map((value, index) => (
                        <div key={index}>
                            <dt className="font-kufi text-base font-bold text-laut">
                                {value.title.trim() || '—'}
                            </dt>
                            <dd>{value.description}</dd>
                        </div>
                    ))}
                </dl>
            )}

            {tab === 'pengurus' && (
                <ul className="divide-y divide-abu px-5 py-2">
                    {content.board_members.map((person, index) => (
                        <li key={index} className="py-2.5">
                            <span className="block font-semibold">
                                {person.name.trim() || '—'}
                            </span>
                            {person.role}
                        </li>
                    ))}
                </ul>
            )}

            {tab === 'fasilitas' && (
                <div className="p-5">
                    <h3 className="font-kufi text-lg font-bold">
                        Fasilitas bersama
                    </h3>
                    {content.facilities_intro && (
                        <p className="mt-1">{content.facilities_intro}</p>
                    )}
                    <ul className="mt-3 list-disc space-y-1 pl-5 marker:text-kunyit-tua">
                        {content.facilities.map((item, index) => (
                            <li key={index}>{item.trim() || '—'}</li>
                        ))}
                    </ul>
                </div>
            )}
        </PreviewFrame>
    );
}

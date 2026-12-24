import { ContentCreatePage } from '@/components/admin/content-pages';
import { programConfig } from '@/components/admin/content-config';
import { index } from '@/routes/admin/programs';

export default function Create(props: {
    label: string;
    hasCover: boolean;
    defaults: Record<string, unknown>;
}) {
    return (
        <ContentCreatePage
            label={props.label}
            hasCover={props.hasCover}
            extras={programConfig.extras}
            routes={programConfig.routes}
        />
    );
}

Create.layout = {
    breadcrumbs: [
        { title: 'Program', href: index() },
        { title: 'Tambah', href: index() },
    ],
};

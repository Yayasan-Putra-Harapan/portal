import { ContentEditPage } from '@/components/admin/content-pages';
import { programConfig } from '@/components/admin/content-config';
import { index } from '@/routes/admin/programs';

export default function Edit(props: {
    record: Parameters<typeof ContentEditPage>[0]['record'];
    label: string;
    hasCover: boolean;
}) {
    return (
        <ContentEditPage
            label={props.label}
            hasCover={props.hasCover}
            extras={programConfig.extras}
            record={props.record}
            routes={programConfig.routes}
        />
    );
}

Edit.layout = {
    breadcrumbs: [
        { title: 'Program', href: index() },
        { title: 'Edit', href: index() },
    ],
};

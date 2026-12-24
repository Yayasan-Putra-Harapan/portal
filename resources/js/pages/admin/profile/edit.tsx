import { ContentEditPage } from '@/components/admin/content-pages';
import { profileConfig } from '@/components/admin/content-config';
import { index } from '@/routes/admin/profile';

export default function Edit(props: {
    record: Parameters<typeof ContentEditPage>[0]['record'];
    label: string;
    hasCover: boolean;
}) {
    return (
        <ContentEditPage
            label={props.label}
            hasCover={props.hasCover}
            extras={profileConfig.extras}
            record={props.record}
            routes={profileConfig.routes}
        />
    );
}

Edit.layout = {
    breadcrumbs: [
        { title: 'Profil', href: index() },
        { title: 'Edit', href: index() },
    ],
};

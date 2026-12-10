import { ContentEditPage } from '@/components/admin/content-pages';
import { profileConfig } from '@/components/admin/content-config';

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

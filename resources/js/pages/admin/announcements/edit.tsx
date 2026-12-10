import { ContentEditPage } from '@/components/admin/content-pages';
import { announcementConfig } from '@/components/admin/content-config';

export default function Edit(props: {
    record: Parameters<typeof ContentEditPage>[0]['record'];
    label: string;
    hasCover: boolean;
}) {
    return (
        <ContentEditPage
            label={props.label}
            hasCover={props.hasCover}
            extras={announcementConfig.extras}
            record={props.record}
            routes={announcementConfig.routes}
        />
    );
}

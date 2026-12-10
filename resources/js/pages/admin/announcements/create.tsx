import { ContentCreatePage } from '@/components/admin/content-pages';
import { announcementConfig } from '@/components/admin/content-config';

export default function Create(props: {
    label: string;
    hasCover: boolean;
    defaults: Record<string, unknown>;
}) {
    return (
        <ContentCreatePage
            label={props.label}
            hasCover={props.hasCover}
            extras={announcementConfig.extras}
            routes={announcementConfig.routes}
        />
    );
}

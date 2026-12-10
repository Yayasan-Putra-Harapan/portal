import { ContentEditPage } from '@/components/admin/content-pages';
import { newsConfig } from '@/components/admin/content-config';

export default function NewsEdit(props: {
    record: Parameters<typeof ContentEditPage>[0]['record'];
    label: string;
    hasCover: boolean;
}) {
    return (
        <ContentEditPage
            label={props.label}
            hasCover={props.hasCover}
            extras={newsConfig.extras}
            record={props.record}
            routes={newsConfig.routes}
        />
    );
}

import { ContentCreatePage } from '@/components/admin/content-pages';
import { newsConfig } from '@/components/admin/content-config';

export default function NewsCreate(props: {
    label: string;
    hasCover: boolean;
    defaults: Record<string, unknown>;
}) {
    return (
        <ContentCreatePage
            label={props.label}
            hasCover={props.hasCover}
            extras={newsConfig.extras}
            routes={newsConfig.routes}
        />
    );
}

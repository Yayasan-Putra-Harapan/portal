import { ContentIndexPage } from '@/components/admin/content-pages';
import { newsConfig } from '@/components/admin/content-config';

export default function NewsIndex(props: {
    rows: Parameters<typeof ContentIndexPage>[0]['rows'];
    label: string;
    hasCover: boolean;
    filters: { q: string | null; status: string | null };
}) {
    return (
        <ContentIndexPage
            rows={props.rows}
            label={props.label}
            hasCover={props.hasCover}
            filters={props.filters}
            routes={newsConfig.routes}
            subtitleColumn={newsConfig.subtitle}
        />
    );
}

import { ContentCreatePage } from '@/components/admin/content-pages';
import { faqConfig } from '@/components/admin/content-config';
import { store } from '@/routes/admin/faqs';

export default function Create(props: {
    label: string;
    hasCover: boolean;
    defaults: { question_id?: number; title?: string };
}) {
    const { question_id: questionId } = props.defaults;

    return (
        <ContentCreatePage
            label={props.label}
            hasCover={props.hasCover}
            extras={faqConfig.extras}
            defaults={props.defaults}
            routes={{
                ...faqConfig.routes,
                storeUrl: questionId
                    ? store.url({ query: { question_id: questionId } })
                    : faqConfig.routes.storeUrl,
            }}
            titleLabel="Pertanyaan"
            bodyLabel="Jawaban resmi"
        />
    );
}

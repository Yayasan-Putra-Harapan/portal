import { ContentEditPage } from '@/components/admin/content-pages';
import { faqConfig } from '@/components/admin/content-config';
import { index } from '@/routes/admin/faqs';

export default function Edit(props: {
    record: Parameters<typeof ContentEditPage>[0]['record'];
    label: string;
    hasCover: boolean;
}) {
    return (
        <ContentEditPage
            label={props.label}
            hasCover={props.hasCover}
            extras={faqConfig.extras}
            record={props.record}
            routes={faqConfig.routes}
            titleLabel="Pertanyaan"
            bodyLabel="Jawaban resmi"
        />
    );
}

Edit.layout = {
    breadcrumbs: [
        { title: 'FAQ Chatbot', href: index() },
        { title: 'Edit', href: index() },
    ],
};

import HumasContentIndex, {
    type HumasContentProps,
} from '@/components/admin/humas-content-index';
import { index } from '@/routes/admin/agenda';

export default function AdminAgendaIndex(
    props: Omit<HumasContentProps, 'baseUrl'>,
) {
    return <HumasContentIndex {...props} baseUrl={index.url()} />;
}

AdminAgendaIndex.layout = {
    breadcrumbs: [{ title: 'Agenda', href: index() }],
};

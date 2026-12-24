import HumasContentIndex, {
    type HumasContentProps,
} from '@/components/admin/humas-content-index';
import { index } from '@/routes/admin/news';

export default function AdminNewsIndex(
    props: Omit<HumasContentProps, 'baseUrl'>,
) {
    return <HumasContentIndex {...props} baseUrl={index.url()} />;
}

AdminNewsIndex.layout = {
    breadcrumbs: [{ title: 'Berita', href: index() }],
};

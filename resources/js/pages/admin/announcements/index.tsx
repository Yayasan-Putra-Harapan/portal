import HumasContentIndex, {
    type HumasContentProps,
} from '@/components/admin/humas-content-index';
import { index } from '@/routes/admin/announcements';

export default function AdminAnnouncementsIndex(
    props: Omit<HumasContentProps, 'baseUrl'>,
) {
    return <HumasContentIndex {...props} baseUrl={index.url()} />;
}

AdminAnnouncementsIndex.layout = {
    breadcrumbs: [{ title: 'Pengumuman', href: index() }],
};

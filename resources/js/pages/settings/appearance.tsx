import { Head } from '@inertiajs/react';
import AppearanceTabs from '@/components/appearance-tabs';
import Heading from '@/components/heading';
import { edit as editAppearance } from '@/routes/appearance';

export default function Appearance() {
    return (
        <>
            <Head title="Tampilan" />
            <div className="space-y-3">
                <Heading
                    variant="small"
                    title="Tampilan"
                    description="Pilih mode terang, gelap, atau ikuti perangkat."
                />
                <AppearanceTabs />
            </div>
        </>
    );
}

Appearance.layout = {
    breadcrumbs: [{ title: 'Tampilan', href: editAppearance() }],
};

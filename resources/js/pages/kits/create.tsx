import AppLayout from '@/layouts/app-layout';
import { KitForm, type KitOptions } from './kit-form';

export default function CreateKit(options: KitOptions) {
    return (
        <AppLayout title="New kit" breadcrumbs={[{ label: 'Kits', href: '/app/kits' }, { label: 'New' }]}>
            <KitForm options={options} submitUrl="/app/kits" method="post" />
        </AppLayout>
    );
}

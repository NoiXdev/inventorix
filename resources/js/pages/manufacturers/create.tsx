import AppLayout from '@/layouts/app-layout';
import { ManufacturerForm } from './manufacturer-form';

export default function CreateManufacturer() {
    return (
        <AppLayout title="New manufacturer" breadcrumbs={[{ label: 'Manufacturers', href: '/app/manufacturers' }, { label: 'New' }]}>
            <ManufacturerForm submitUrl="/app/manufacturers" method="post" />
        </AppLayout>
    );
}

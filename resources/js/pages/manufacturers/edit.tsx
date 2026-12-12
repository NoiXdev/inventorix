import AppLayout from '@/layouts/app-layout';
import { ManufacturerForm, type ManufacturerInitial } from './manufacturer-form';

export default function EditManufacturer({ manufacturer }: { manufacturer: ManufacturerInitial }) {
    return (
        <AppLayout title="Edit manufacturer" breadcrumbs={[{ label: 'Manufacturers', href: '/app/manufacturers' }, { label: manufacturer.name }]}>
            <ManufacturerForm initial={manufacturer} submitUrl={`/app/manufacturers/${manufacturer.id}`} method="put" />
        </AppLayout>
    );
}

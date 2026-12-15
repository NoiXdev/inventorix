import AppLayout from '@/layouts/app-layout';
import { t } from '@/lib/i18n';
import { ManufacturerForm, type ManufacturerInitial } from './manufacturer-form';

export default function EditManufacturer({ manufacturer }: { manufacturer: ManufacturerInitial }) {
    return (
        <AppLayout title={t('manufacturers.edit_title')} breadcrumbs={[{ label: t('nav.item.manufacturers'), href: '/app/manufacturers' }, { label: manufacturer.name }]}>
            <ManufacturerForm initial={manufacturer} submitUrl={`/app/manufacturers/${manufacturer.id}`} method="put" />
        </AppLayout>
    );
}

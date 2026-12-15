import AppLayout from '@/layouts/app-layout';
import { t } from '@/lib/i18n';
import { ManufacturerForm } from './manufacturer-form';

export default function CreateManufacturer() {
    return (
        <AppLayout title={t('manufacturers.new')} breadcrumbs={[{ label: t('nav.item.manufacturers'), href: '/app/manufacturers' }, { label: t('common.new') }]}>
            <ManufacturerForm submitUrl="/app/manufacturers" method="post" />
        </AppLayout>
    );
}

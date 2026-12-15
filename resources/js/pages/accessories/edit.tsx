import AppLayout from '@/layouts/app-layout';
import { AccessoryForm, type AccessoryInitial, type AccessoryOptions } from './accessory-form';
import { t } from '@/lib/i18n';

export default function EditAccessory({ accessory, ...options }: AccessoryOptions & { accessory: AccessoryInitial }) {
    return (
        <AppLayout title={t('accessories.edit_title')} breadcrumbs={[{ label: t('accessories.title'), href: '/app/accessories' }, { label: accessory.name ?? t('accessories.singular') }]}>
            <AccessoryForm initial={accessory} options={options} submitUrl={`/app/accessories/${accessory.id}`} method="put" />
        </AppLayout>
    );
}

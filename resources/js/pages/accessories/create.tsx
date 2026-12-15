import AppLayout from '@/layouts/app-layout';
import { AccessoryForm, type AccessoryOptions } from './accessory-form';
import { t } from '@/lib/i18n';

export default function CreateAccessory(options: AccessoryOptions) {
    return (
        <AppLayout title={t('accessories.new')} breadcrumbs={[{ label: t('accessories.title'), href: '/app/accessories' }, { label: t('common.new') }]}>
            <AccessoryForm options={options} submitUrl="/app/accessories" method="post" />
        </AppLayout>
    );
}

import AppLayout from '@/layouts/app-layout';
import { ConsumableForm, type ConsumableOptions } from './consumable-form';
import { t } from '@/lib/i18n';

export default function CreateConsumable(options: ConsumableOptions) {
    return (
        <AppLayout title={t('consumables.new')} breadcrumbs={[{ label: t('consumables.title'), href: '/app/consumables' }, { label: t('common.new') }]}>
            <ConsumableForm options={options} submitUrl="/app/consumables" method="post" />
        </AppLayout>
    );
}

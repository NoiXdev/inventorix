import AppLayout from '@/layouts/app-layout';
import { ConsumableForm, type ConsumableInitial, type ConsumableOptions } from './consumable-form';
import { t } from '@/lib/i18n';

export default function EditConsumable({ consumable, ...options }: ConsumableOptions & { consumable: ConsumableInitial }) {
    return (
        <AppLayout title={t('consumables.edit_title')} breadcrumbs={[{ label: t('consumables.title'), href: '/app/consumables' }, { label: consumable.name ?? t('consumables.singular') }]}>
            <ConsumableForm initial={consumable} options={options} submitUrl={`/app/consumables/${consumable.id}`} method="put" />
        </AppLayout>
    );
}

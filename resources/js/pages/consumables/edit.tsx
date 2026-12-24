import { ConsumableForm, type ConsumableInitial, type ConsumableOptions } from './consumable-form';
import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';

export default function EditConsumable({ consumable, ...options }: ConsumableOptions & { consumable: ConsumableInitial }) {
    const show = `/app/consumables/${consumable.id}`;
    const eyebrow = useRecordEyebrow(consumable.name, show);
    return (
        <ConsumableForm
            title={t('consumables.edit_title')}
            breadcrumbs={[{ label: t('consumables.title'), href: '/app/consumables' }, { label: consumable.name ?? t('consumables.singular') }]}
            eyebrow={eyebrow}
            cancelHref={show}
            initial={consumable}
            options={options}
            submitUrl={show}
            method="put"
        />
    );
}

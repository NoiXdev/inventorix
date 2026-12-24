import { ConsumableForm, type ConsumableOptions } from './consumable-form';
import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';

export default function CreateConsumable(options: ConsumableOptions) {
    const eyebrow = useRecordEyebrow();
    return (
        <ConsumableForm
            title={t('consumables.new')}
            breadcrumbs={[{ label: t('consumables.title'), href: '/app/consumables' }, { label: t('common.new') }]}
            eyebrow={eyebrow}
            cancelHref="/app/consumables"
            options={options}
            submitUrl="/app/consumables"
            method="post"
        />
    );
}

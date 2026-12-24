import { AccessoryForm, type AccessoryInitial, type AccessoryOptions } from './accessory-form';
import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';

export default function EditAccessory({ accessory, ...options }: AccessoryOptions & { accessory: AccessoryInitial }) {
    const show = `/app/accessories/${accessory.id}`;
    const eyebrow = useRecordEyebrow(accessory.name ?? t('accessories.singular'), show);
    return (
        <AccessoryForm
            title={t('accessories.edit_title')}
            breadcrumbs={[{ label: t('accessories.title'), href: '/app/accessories' }, { label: accessory.name ?? t('accessories.singular') }]}
            eyebrow={eyebrow}
            cancelHref={show}
            initial={accessory}
            options={options}
            submitUrl={show}
            method="put"
        />
    );
}

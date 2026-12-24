import { AccessoryForm, type AccessoryOptions } from './accessory-form';
import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';

export default function CreateAccessory(options: AccessoryOptions) {
    const eyebrow = useRecordEyebrow();
    return (
        <AccessoryForm
            title={t('accessories.new')}
            breadcrumbs={[{ label: t('accessories.title'), href: '/app/accessories' }, { label: t('common.new') }]}
            eyebrow={eyebrow}
            cancelHref="/app/accessories"
            options={options}
            submitUrl="/app/accessories"
            method="post"
        />
    );
}

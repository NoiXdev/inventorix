import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';
import { ManufacturerForm } from './manufacturer-form';

export default function CreateManufacturer() {
    const eyebrow = useRecordEyebrow();
    return (
        <ManufacturerForm
            title={t('manufacturers.new')}
            breadcrumbs={[{ label: t('nav.item.manufacturers'), href: '/app/manufacturers' }, { label: t('common.new') }]}
            eyebrow={eyebrow}
            cancelHref="/app/manufacturers"
            submitUrl="/app/manufacturers"
            method="post"
        />
    );
}

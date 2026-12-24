import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';
import { ManufacturerForm, type ManufacturerInitial } from './manufacturer-form';

export default function EditManufacturer({ manufacturer }: { manufacturer: ManufacturerInitial }) {
    const eyebrow = useRecordEyebrow(manufacturer.name);
    return (
        <ManufacturerForm
            title={t('manufacturers.edit_title')}
            breadcrumbs={[{ label: t('nav.item.manufacturers'), href: '/app/manufacturers' }, { label: manufacturer.name }]}
            eyebrow={eyebrow}
            cancelHref="/app/manufacturers"
            initial={manufacturer}
            submitUrl={`/app/manufacturers/${manufacturer.id}`}
            method="put"
        />
    );
}

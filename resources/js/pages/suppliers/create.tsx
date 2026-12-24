import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';
import { SupplierForm, type Option } from './supplier-form';

export default function CreateSupplier({ countryOptions }: { countryOptions: Option[] }) {
    const eyebrow = useRecordEyebrow();
    return (
        <SupplierForm
            title={t('suppliers.new')}
            breadcrumbs={[{ label: t('nav.item.suppliers'), href: '/app/suppliers' }, { label: t('common.new') }]}
            eyebrow={eyebrow}
            cancelHref="/app/suppliers"
            countryOptions={countryOptions}
            submitUrl="/app/suppliers"
            method="post"
        />
    );
}

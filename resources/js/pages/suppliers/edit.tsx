import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';
import { SupplierForm, type SupplierInitial, type Option } from './supplier-form';

export default function EditSupplier({ supplier, countryOptions }: { supplier: SupplierInitial; countryOptions: Option[] }) {
    const eyebrow = useRecordEyebrow(supplier.name);
    return (
        <SupplierForm
            title={t('suppliers.edit_title')}
            breadcrumbs={[{ label: t('nav.item.suppliers'), href: '/app/suppliers' }, { label: supplier.name }]}
            eyebrow={eyebrow}
            cancelHref="/app/suppliers"
            initial={supplier}
            countryOptions={countryOptions}
            submitUrl={`/app/suppliers/${supplier.id}`}
            method="put"
        />
    );
}

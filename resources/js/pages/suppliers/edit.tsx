import AppLayout from '@/layouts/app-layout';
import { t } from '@/lib/i18n';
import { SupplierForm, type SupplierInitial, type Option } from './supplier-form';

export default function EditSupplier({ supplier, countryOptions }: { supplier: SupplierInitial; countryOptions: Option[] }) {
    return (
        <AppLayout title={t('suppliers.edit_title')} breadcrumbs={[{ label: t('nav.item.suppliers'), href: '/app/suppliers' }, { label: supplier.name }]}>
            <SupplierForm initial={supplier} countryOptions={countryOptions} submitUrl={`/app/suppliers/${supplier.id}`} method="put" />
        </AppLayout>
    );
}

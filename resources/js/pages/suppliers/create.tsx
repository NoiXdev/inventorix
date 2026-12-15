import AppLayout from '@/layouts/app-layout';
import { t } from '@/lib/i18n';
import { SupplierForm, type Option } from './supplier-form';

export default function CreateSupplier({ countryOptions }: { countryOptions: Option[] }) {
    return (
        <AppLayout title={t('suppliers.new')} breadcrumbs={[{ label: t('nav.item.suppliers'), href: '/app/suppliers' }, { label: t('common.new') }]}>
            <SupplierForm countryOptions={countryOptions} submitUrl="/app/suppliers" method="post" />
        </AppLayout>
    );
}

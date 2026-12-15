import AppLayout from '@/layouts/app-layout';
import { LicenseForm, type LicenseInitial, type LicenseOptions } from './license-form';
import { t } from '@/lib/i18n';

export default function EditLicense({ license, ...options }: LicenseOptions & { license: LicenseInitial }) {
    return (
        <AppLayout title={t('licenses.edit_title', { name: license.name })} breadcrumbs={[{ label: t('licenses.title'), href: '/app/licenses' }, { label: license.name, href: `/app/licenses/${license.id}` }, { label: t('common.edit') }]}>
            <LicenseForm initial={license} options={options} submitUrl={`/app/licenses/${license.id}`} method="put" />
        </AppLayout>
    );
}

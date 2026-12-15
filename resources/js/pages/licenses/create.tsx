import AppLayout from '@/layouts/app-layout';
import { LicenseForm, type LicenseOptions } from './license-form';
import { t } from '@/lib/i18n';

export default function CreateLicense(options: LicenseOptions) {
    return (
        <AppLayout title={t('licenses.new')} breadcrumbs={[{ label: t('licenses.title'), href: '/app/licenses' }, { label: t('common.new') }]}>
            <LicenseForm options={options} submitUrl="/app/licenses" method="post" />
        </AppLayout>
    );
}

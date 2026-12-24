import { LicenseForm, type LicenseOptions } from './license-form';
import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';

export default function CreateLicense(options: LicenseOptions) {
    const eyebrow = useRecordEyebrow();
    return (
        <LicenseForm
            title={t('licenses.new')}
            breadcrumbs={[{ label: t('licenses.title'), href: '/app/licenses' }, { label: t('common.new') }]}
            eyebrow={eyebrow}
            cancelHref="/app/licenses"
            options={options}
            submitUrl="/app/licenses"
            method="post"
        />
    );
}

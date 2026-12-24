import { LicenseForm, type LicenseInitial, type LicenseOptions } from './license-form';
import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';

export default function EditLicense({ license, ...options }: LicenseOptions & { license: LicenseInitial }) {
    const show = `/app/licenses/${license.id}`;
    const eyebrow = useRecordEyebrow(license.name, show);
    return (
        <LicenseForm
            title={t('licenses.edit_title', { name: license.name })}
            breadcrumbs={[{ label: t('licenses.title'), href: '/app/licenses' }, { label: license.name, href: show }, { label: t('common.edit') }]}
            eyebrow={eyebrow}
            cancelHref={show}
            initial={license}
            options={options}
            submitUrl={show}
            method="put"
        />
    );
}

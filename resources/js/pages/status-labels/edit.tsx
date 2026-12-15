import AppLayout from '@/layouts/app-layout';
import { t } from '@/lib/i18n';
import { StatusLabelForm, type Option, type StatusLabelInitial } from './status-label-form';

export default function EditStatusLabel({ label, typeOptions }: { label: StatusLabelInitial; typeOptions: Option[] }) {
    return (
        <AppLayout title={t('status_labels.edit_title')} breadcrumbs={[{ label: t('nav.item.status_labels'), href: '/app/status-labels' }, { label: label.name ?? t('status_labels.fallback') }]}>
            <StatusLabelForm initial={label} typeOptions={typeOptions} submitUrl={`/app/status-labels/${label.id}`} method="put" />
        </AppLayout>
    );
}

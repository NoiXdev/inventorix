import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';
import { StatusLabelForm, type Option, type StatusLabelInitial } from './status-label-form';

export default function EditStatusLabel({ label, typeOptions }: { label: StatusLabelInitial; typeOptions: Option[] }) {
    const name = label.name ?? t('status_labels.fallback');
    const eyebrow = useRecordEyebrow(name);
    return (
        <StatusLabelForm
            title={t('status_labels.edit_title')}
            breadcrumbs={[{ label: t('nav.item.status_labels'), href: '/app/status-labels' }, { label: name }]}
            eyebrow={eyebrow}
            cancelHref="/app/status-labels"
            initial={label}
            typeOptions={typeOptions}
            submitUrl={`/app/status-labels/${label.id}`}
            method="put"
        />
    );
}

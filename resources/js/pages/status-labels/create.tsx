import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';
import { StatusLabelForm, type Option } from './status-label-form';

export default function CreateStatusLabel({ typeOptions }: { typeOptions: Option[] }) {
    const eyebrow = useRecordEyebrow();
    return (
        <StatusLabelForm
            title={t('status_labels.new')}
            breadcrumbs={[{ label: t('nav.item.status_labels'), href: '/app/status-labels' }, { label: t('common.new') }]}
            eyebrow={eyebrow}
            cancelHref="/app/status-labels"
            typeOptions={typeOptions}
            submitUrl="/app/status-labels"
            method="post"
        />
    );
}

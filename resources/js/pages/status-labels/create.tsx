import AppLayout from '@/layouts/app-layout';
import { t } from '@/lib/i18n';
import { StatusLabelForm, type Option } from './status-label-form';

export default function CreateStatusLabel({ typeOptions }: { typeOptions: Option[] }) {
    return (
        <AppLayout title={t('status_labels.new')} breadcrumbs={[{ label: t('nav.item.status_labels'), href: '/app/status-labels' }, { label: t('common.new') }]}>
            <StatusLabelForm typeOptions={typeOptions} submitUrl="/app/status-labels" method="post" />
        </AppLayout>
    );
}

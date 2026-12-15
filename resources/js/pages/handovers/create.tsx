import AppLayout from '@/layouts/app-layout';
import { HandoverWizard, type HandoverWizardProps } from './handover-wizard';
import { t } from '@/lib/i18n';

export default function CreateHandover(props: HandoverWizardProps) {
    return (
        <AppLayout title={t('handover.action.new')} breadcrumbs={[{ label: t('nav.item.handovers'), href: '/app/handovers' }, { label: t('common.new') }]}>
            <HandoverWizard {...props} />
        </AppLayout>
    );
}

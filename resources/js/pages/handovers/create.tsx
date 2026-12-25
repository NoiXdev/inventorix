import { HandoverWizard, type HandoverWizardProps } from './handover-wizard';
import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';

export default function CreateHandover(props: HandoverWizardProps) {
    const eyebrow = useRecordEyebrow();

    return (
        <HandoverWizard
            {...props}
            title={t('handover.action.new')}
            breadcrumbs={[{ label: t('nav.item.handovers'), href: '/app/handovers' }, { label: t('common.new') }]}
            eyebrow={eyebrow}
            cancelHref="/app/handovers"
        />
    );
}

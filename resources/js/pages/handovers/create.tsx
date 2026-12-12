import AppLayout from '@/layouts/app-layout';
import { HandoverWizard, type HandoverWizardProps } from './handover-wizard';

export default function CreateHandover(props: HandoverWizardProps) {
    return (
        <AppLayout title="New handover" breadcrumbs={[{ label: 'Handovers', href: '/app/handovers' }, { label: 'New' }]}>
            <HandoverWizard {...props} />
        </AppLayout>
    );
}

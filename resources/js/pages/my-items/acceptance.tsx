import { Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Card } from '@noix-dev/brix-react';
import { AcceptanceForm, type AcceptanceData } from '@/components/acceptance/acceptance-form';
import { t } from '@/lib/i18n';

interface Props {
    acceptance: AcceptanceData;
    submitUrl: string;
}

/** Answering a check-out acceptance from inside the app. */
export default function MyAcceptance({ acceptance, submitUrl }: Props) {
    return (
        <AppLayout title={t('acceptance.confirm_receipt')}>
            <div className="mx-auto w-full max-w-2xl space-y-4">
                <Link href="/app/my-items" className="text-sm text-muted-foreground hover:underline">{t('acceptance.back_to_my_items')}</Link>
                <Card>
                    <AcceptanceForm acceptance={acceptance} submitUrl={submitUrl} />
                </Card>
            </div>
        </AppLayout>
    );
}

import { Head } from '@inertiajs/react';
import { Card } from '@noix-dev/brix-react';
import { AcceptanceForm, type AcceptanceData } from '@/components/acceptance/acceptance-form';
import { t } from '@/lib/i18n';

interface Props {
    acceptance: AcceptanceData;
    /** Signed URL the answer is posted to. */
    submitUrl: string;
}

/**
 * Reached through the signed link in the check-out mail, without logging in:
 * the user accepts or declines the item, optionally with a signature.
 */
export default function AcceptanceRespond({ acceptance, submitUrl }: Props) {
    return (
        <div className="flex min-h-screen items-start justify-center bg-background p-4 sm:items-center">
            <Head title={t('acceptance.confirm_receipt')} />
            <Card className="w-full max-w-2xl">
                <AcceptanceForm acceptance={acceptance} submitUrl={submitUrl} headingAs="h1" />
            </Card>
        </div>
    );
}

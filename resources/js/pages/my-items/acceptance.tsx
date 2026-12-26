import { PlainPage } from '@/components/page/plain-page';
import { AcceptanceForm, type AcceptanceData } from '@/components/acceptance/acceptance-form';
import { t } from '@/lib/i18n';

interface Props {
    acceptance: AcceptanceData;
    submitUrl: string;
}

/** Answering a check-out acceptance from inside the app. */
export default function MyAcceptance({ acceptance, submitUrl }: Props) {
    return (
        <PlainPage
            title={t('acceptance.confirm_receipt')}
            breadcrumbs={[
                { label: t('my_items.title'), href: '/app/my-items' },
                { label: t('acceptance.confirm_receipt') },
            ]}
            eyebrow={{ label: t('nav.item.my_items'), href: '/app/my-items' }}
        >
            <div className="max-w-2xl">
                <AcceptanceForm acceptance={acceptance} submitUrl={submitUrl} />
            </div>
        </PlainPage>
    );
}

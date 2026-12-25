import { useState } from 'react';
import { Button } from '@noix-dev/brix-react';
import { PlainPage } from '@/components/page/plain-page';
import { NumberField } from '@/components/form/number-field';
import { QrPrintModal } from '@/components/qr-print/qr-print-modal';
import type { LabelItem } from '@/plugins/qr-print/types';
import { t } from '@/lib/i18n';

export default function QrGenerator() {
    const [amount, setAmount] = useState('20');
    const [items, setItems] = useState<LabelItem[] | null>(null);
    const [loading, setLoading] = useState(false);

    const n = Math.max(1, Math.min(1000, parseInt(amount || '0', 10) || 0));

    const printLabels = async () => {
        setLoading(true);
        try {
            const res = await fetch(`/app/qr-generator/codes?amount=${n}`, {
                headers: { 'X-Requested-With': 'XMLHttpRequest', Accept: 'application/json' },
            });
            const data = (await res.json()) as { uuids: string[] };
            setItems(data.uuids.map((u) => ({ uuid: u })));
        } finally { setLoading(false); }
    };

    return (
        <PlainPage title={t('nav.item.qr_generator')} breadcrumbs={[{ label: t('nav.item.qr_generator') }]}>
            <div className="space-y-4 p-4">
                <p className="text-muted-foreground text-sm">{t('qr_generator.description')}</p>
                <div className="max-w-md space-y-4">
                    <NumberField id="amount" label={t('qr_generator.amount')} step="1" min="1" value={amount} onChange={setAmount} />
                    <div className="flex gap-2">
                        <Button asChild variant="outline"><a href={`/app/qr-generator/download?amount=${n}`}>{t('qr_generator.download')}</a></Button>
                        <Button type="button" onClick={printLabels} loading={loading}>{t('qr_generator.print')}</Button>
                    </div>
                </div>
            </div>
            <QrPrintModal open={!!items} items={items ?? []} onClose={() => setItems(null)} />
        </PlainPage>
    );
}

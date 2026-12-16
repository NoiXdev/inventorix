import { useMemo, useState } from 'react';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@noix-dev/brix-react';
import { QrCode } from 'lucide-react';
import { QrPrintModal } from '@/components/qr-print/qr-print-modal';
import { qrMatrix } from '@/plugins/qr-print/qr';
import type { LabelItem } from '@/plugins/qr-print/types';
import { t } from '@/lib/i18n';

/** Quiet zone around the code, in modules, so scanners find its edge on any background. */
const MARGIN = 2;

/** The asset's label QR code (its id, as printed and scanned), with a button to print the label. */
export function AssetQrCard({ item }: { item: LabelItem }) {
    const [printing, setPrinting] = useState(false);
    const matrix = useMemo(() => qrMatrix(item.uuid), [item.uuid]);
    const size = matrix.length + MARGIN * 2;
    const titleId = `asset-qr-${item.uuid}`;

    return (
        <Card role="region" aria-labelledby={titleId}>
            <CardHeader><CardTitle id={titleId}>{t('assets.qr.title')}</CardTitle></CardHeader>
            <CardContent className="space-y-3">
                <svg role="img" aria-label={t('assets.qr.image', { id: item.uuid })} viewBox={`0 0 ${size} ${size}`}
                    shapeRendering="crispEdges" className="mx-auto aspect-square w-full max-w-48 rounded-md border bg-white text-black">
                    {matrix.flatMap((row, y) => row.map((on, x) => (on
                        ? <rect key={`${x}-${y}`} x={x + MARGIN} y={y + MARGIN} width={1} height={1} fill="currentColor" />
                        : null)))}
                </svg>
                <p className="text-center font-mono text-xs break-all text-muted-foreground">{item.uuid}</p>
                <Button variant="outline" className="w-full" onClick={() => setPrinting(true)}>
                    <QrCode className="h-4 w-4" />{t('assets.qr.print')}
                </Button>
            </CardContent>
            <QrPrintModal open={printing} items={[item]} onClose={() => setPrinting(false)} />
        </Card>
    );
}

import { useEffect, useRef, useState } from 'react';
import { Button, Callout, Dialog, Label, RadioGroup } from '@noix-dev/brix-react';
import { SelectField } from '@/components/form/select-field';
import { PrintController } from '@/plugins/qr-print/controller';
import { composeLabel } from '@/plugins/qr-print/layout';
import { isWebUsbAvailable } from '@/plugins/qr-print/webusb-transport';
import { DK_ROLLS, getRollById } from '@/plugins/qr-print/dk-rolls';
import type { LabelItem, LayoutKind } from '@/plugins/qr-print/types';
import { t } from '@/lib/i18n';
import { hardwareError } from './hardware-error';

const STORAGE_ROLL = 'qrPrint.lastRollId';
const STORAGE_LAYOUT = 'qrPrint.lastLayout';

interface Props { open: boolean; items: LabelItem[]; onClose: () => void }

export function QrPrintModal({ open, items, onClose }: Props) {
    const controllerRef = useRef<PrintController | undefined>(undefined);
    if (!controllerRef.current) controllerRef.current = new PrintController();
    const controller = controllerRef.current;

    const webUsbSupported = isWebUsbAvailable();
    const canUseAsset = items.length > 0 && items.every((i) => !!i.metadata);

    const [rollId, setRollId] = useState<string>(() => {
        const stored = localStorage.getItem(STORAGE_ROLL);
        // Fall back to the first enabled roll if nothing stored or the stored roll was disabled.
        return stored && DK_ROLLS.some((r) => r.id === stored) ? stored : DK_ROLLS[0].id;
    });
    const [layout, setLayout] = useState<LayoutKind>(() => {
        const stored = (localStorage.getItem(STORAGE_LAYOUT) as LayoutKind | null) ?? 'qr-uuid';
        return stored === 'qr-asset' && !canUseAsset ? 'qr-uuid' : stored;
    });
    const [paired, setPaired] = useState(false);
    const [pairing, setPairing] = useState(false);
    const [printing, setPrinting] = useState(false);
    const [completed, setCompleted] = useState(0);
    const [error, setError] = useState<string | null>(null);
    const [status, setStatus] = useState<string | null>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    // reconnect on open
    useEffect(() => {
        if (!open || !webUsbSupported) return;
        controller.tryReconnect().then(setPaired).catch(() => {});
    }, [open, webUsbSupported, controller]);

    // live preview
    useEffect(() => {
        if (!open || !items[0]) return;
        let cancelled = false;
        (async () => {
            const image = await composeLabel(items[0], getRollById(rollId), layout);
            if (cancelled || !canvasRef.current) return;
            canvasRef.current.width = image.width;
            canvasRef.current.height = image.height;
            canvasRef.current.getContext('2d')?.putImageData(image, 0, 0);
        })();
        return () => { cancelled = true; };
    }, [open, items, rollId, layout]);

    const pair = async () => {
        setPairing(true); setError(null);
        try { await controller.pair(); setPaired(true); }
        catch (e) { const m = (e as Error)?.message ?? ''; if (!m.includes('No device selected')) setError(hardwareError('qr_print.pair_failed', e)); }
        finally { setPairing(false); }
    };

    const doPrint = async () => {
        if (!paired) { setError(t('qr_print.not_connected')); return; }
        setPrinting(true); setError(null);
        localStorage.setItem(STORAGE_ROLL, rollId);
        localStorage.setItem(STORAGE_LAYOUT, layout);
        try {
            await controller.print({ items, roll: getRollById(rollId), layout }, (p) => setCompleted(p.completedLabels));
            setStatus(t('qr_print.printed', { done: items.length, total: items.length }));
        } catch (e) { setError(hardwareError('qr_print.print_failed', e)); }
        finally { setPrinting(false); }
    };

    const cancel = async () => { await controller.cancel(); setStatus(t('qr_print.stopped', { done: completed, total: items.length })); setPrinting(false); };

    const layouts: { value: LayoutKind; label: string; disabled: boolean }[] = [
        { value: 'qr-only', label: t('qr_print.layout_qr_only'), disabled: false },
        { value: 'qr-uuid', label: t('qr_print.layout_qr_uuid'), disabled: false },
        { value: 'qr-asset', label: t('qr_print.layout_qr_asset'), disabled: !canUseAsset },
    ];

    return (
        <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }} title={t('qr_print.title', { count: items.length })}
            description={t('qr_print.description')}>
            {!webUsbSupported ? (
                <Callout tone="warning">
                    {t('qr_print.unsupported')}
                </Callout>
            ) : (
                <div className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <SelectField id="qr-roll" label={t('qr_print.roll')} value={rollId} onChange={setRollId}
                            options={DK_ROLLS.map((r) => ({ value: r.id, label: r.label }))} />
                        <div className="space-y-2">
                            <Label id="qr-layout-label">{t('qr_print.layout')}</Label>
                            <RadioGroup aria-labelledby="qr-layout-label" name="qr-layout" value={layout}
                                onValueChange={(v) => setLayout(v as LayoutKind)}
                                options={layouts.map((l) => ({
                                    value: l.value, label: l.label, disabled: l.disabled,
                                    reason: l.disabled ? t('qr_print.needs_asset_data') : undefined,
                                }))} />
                        </div>
                    </div>

                    <canvas ref={canvasRef} className="max-h-[320px] max-w-full rounded-md border object-contain" />

                    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                    {status && <p role="status" className="text-sm text-muted-foreground">{status}</p>}
                    {printing && <p className="text-sm text-muted-foreground">{completed} / {items.length}</p>}

                    <div className="flex gap-2">
                        {!paired
                            ? <Button type="button" onClick={pair} loading={pairing}>{t('qr_print.pair')}</Button>
                            : <Button type="button" onClick={doPrint} loading={printing}>{t('qr_print.print')}</Button>}
                        {printing && <Button type="button" variant="outline" onClick={cancel}>{t('common.cancel')}</Button>}
                        <Button type="button" variant="ghost" onClick={onClose}>{t('common.close')}</Button>
                    </div>
                </div>
            )}
        </Dialog>
    );
}

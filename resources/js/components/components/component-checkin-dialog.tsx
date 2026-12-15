import type { FormEvent } from 'react';
import { useForm } from '@inertiajs/react';
import { Button, Dialog } from '@noix-dev/brix-react';
import { NumberField } from '@/components/form/number-field';
import { TextareaField } from '@/components/form/textarea-field';
import { t } from '@/lib/i18n';

/** Check some or all of the units in one component_assets row back in. */
export function ComponentCheckinDialog({ rowId, qty, where, onClose }: { rowId: string; qty: number; where: string; onClose: () => void }) {
    const form = useForm({ qty: String(qty), note: '' });
    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(`/app/component-assets/${rowId}/checkin`, { preserveScroll: true, onSuccess: onClose });
    };

    return (
        <Dialog open onOpenChange={(o) => !o && onClose()} title={t('assets.checkin')} aria-describedby="component-checkin-description">
            <form onSubmit={submit} className="space-y-4">
                <p id="component-checkin-description" className="text-sm text-muted-foreground">{t('components.installed_in', { qty, where })}</p>
                <NumberField id="checkin_qty" label={t('components.quantity_to_checkin')} required step="1" min="1" max={String(qty)}
                    value={form.data.qty} onChange={(v) => form.setData('qty', v)} error={form.errors.qty} />
                <TextareaField id="checkin_note" label={t('common.note')} rows={3} value={form.data.note} onChange={(v) => form.setData('note', v)} error={form.errors.note} />
                <div className="flex justify-end gap-2 pt-2">
                    <Button type="button" variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
                    <Button type="submit" loading={form.processing}>{t('assets.checkin')}</Button>
                </div>
            </form>
        </Dialog>
    );
}

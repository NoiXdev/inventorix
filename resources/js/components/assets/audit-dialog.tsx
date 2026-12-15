import { useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import { ClipboardCheck } from 'lucide-react';
import { Button, Dialog } from '@noix-dev/brix-react';
import { ComboboxField } from '@/components/form/combobox-field';
import { DateField } from '@/components/form/date-field';
import { TextareaField } from '@/components/form/textarea-field';
import { t } from '@/lib/i18n';

export interface AuditOptions {
    locationOptions: { value: string; label: string }[];
    /** Proposed next audit date (today + audit interval), null without an interval. */
    nextAuditDate: string | null;
}

interface Props {
    assetId: string;
    /** Where the asset is now, shown as what an empty location keeps. */
    locationName: string | null;
    /** Loaded when the dialog opens. */
    options?: AuditOptions | null;
}

/** Audit an asset: confirm it was seen, optionally at another location, and set the next audit. */
export function AuditDialog({ assetId, locationName, options }: Props) {
    const [open, setOpen] = useState(false);
    const openDialog = () => {
        setOpen(true);
        if (!options) router.reload({ only: ['auditOptions'] });
    };

    return (
        <>
            <Button variant="outline" onClick={openDialog}><ClipboardCheck className="h-4 w-4" /> {t('nav.item.audit')}</Button>
            <Dialog open={open} onOpenChange={setOpen} title={t('nav.item.audit')} aria-describedby="audit-dialog-description">
                <div className="space-y-4">
                    <p id="audit-dialog-description" className="text-sm text-muted-foreground">
                        {options ? t('assets.audit.dialog_desc') : t('common.loading')}
                    </p>
                    {options && <AuditForm assetId={assetId} locationName={locationName} options={options} onDone={() => setOpen(false)} />}
                </div>
            </Dialog>
        </>
    );
}

function AuditForm({ assetId, locationName, options, onDone }: { assetId: string; locationName: string | null; options: AuditOptions; onDone: () => void }) {
    const form = useForm({ location_id: '', next_audit_date: options.nextAuditDate ?? '', note: '' });
    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(`/app/assets/${assetId}/audit`, { preserveScroll: true, onSuccess: onDone });
    };

    return (
        <form onSubmit={submit} className="space-y-4">
            <ComboboxField id="audit_location_id" label={t('assets.audit.seen_at')} nullable options={options.locationOptions}
                value={form.data.location_id} onChange={(v) => form.setData('location_id', v)} error={form.errors.location_id}
                hint={locationName ? t('assets.audit.hint_stays', { location: locationName }) : t('assets.audit.hint_unchanged')} />
            <DateField id="next_audit_date" label={t('assets.field.next_audit')} value={form.data.next_audit_date}
                onChange={(v) => form.setData('next_audit_date', v)} error={form.errors.next_audit_date} />
            <TextareaField id="audit_note" label={t('common.note')} rows={3} value={form.data.note}
                onChange={(v) => form.setData('note', v)} error={form.errors.note} />
            <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={onDone}>{t('common.cancel')}</Button>
                <Button type="submit" loading={form.processing}>{t('nav.item.audit')}</Button>
            </div>
        </form>
    );
}

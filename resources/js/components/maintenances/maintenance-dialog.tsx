import { useEffect, useMemo } from 'react';
import { useForm } from '@inertiajs/react';
import { Button, Checkbox, Dialog, Label } from '@noix-dev/brix-react';
import { TextField } from '@/components/form/text-field';
import { TextareaField } from '@/components/form/textarea-field';
import { DateField } from '@/components/form/date-field';
import { NumberField } from '@/components/form/number-field';
import { SelectField } from '@/components/form/select-field';
import { ComboboxField } from '@/components/form/combobox-field';
import { FormError } from '@/components/form/form-error';
import type { MaintenanceRow, Option } from './types';
import { t } from '@/lib/i18n';

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editing: MaintenanceRow | null;
    /** Fixed asset (asset page). Without it an asset picker is shown on create. */
    assetId?: string;
    assetOptions?: Option[] | null;
    typeOptions: Option[];
    supplierOptions: Option[];
}

// Local calendar date (toISOString would give the UTC date).
const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const emptyData = (assetId: string) => ({
    asset_id: assetId, type: '', title: '', supplier_id: '', start_date: today(), completion_date: '',
    is_warranty: false, cost: '', notes: '',
});

export function MaintenanceDialog({ open, onOpenChange, editing, assetId, assetOptions, typeOptions, supplierOptions }: Props) {
    const form = useForm(emptyData(assetId ?? ''));
    const { setData, clearErrors } = form;

    // Reset the form whenever the dialog opens for a (new) target.
    useEffect(() => {
        if (!open) return;
        clearErrors();
        setData(editing
            ? {
                asset_id: editing.asset_id, type: editing.type, title: editing.title, supplier_id: editing.supplier_id ?? '',
                start_date: editing.start_date, completion_date: editing.completion_date ?? '',
                is_warranty: editing.is_warranty, cost: editing.cost ?? '', notes: editing.notes ?? '',
            }
            : emptyData(assetId ?? ''));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, editing, assetId]);

    // A row keeps its soft-deleted supplier selectable.
    const suppliers = useMemo(() => {
        if (editing?.supplier_id && !supplierOptions.some((o) => o.value === editing.supplier_id)) {
            return [...supplierOptions, { value: editing.supplier_id, label: editing.supplier_name ?? editing.supplier_id }];
        }
        return supplierOptions;
    }, [editing, supplierOptions]);

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        const opts = { preserveScroll: true, onSuccess: () => { onOpenChange(false); form.reset(); } };
        if (editing) form.put(`/app/maintenances/${editing.id}`, opts);
        else form.post('/app/maintenances', opts);
    };

    const showAssetPicker = !assetId && !editing;

    return (
        <Dialog open={open} onOpenChange={onOpenChange} title={editing ? t('maintenances.dialog.edit') : t('maintenances.add')}
            aria-describedby="maintenance-dialog-description">
            <form onSubmit={submit} className="space-y-4">
                <p id="maintenance-dialog-description" className="text-sm text-muted-foreground">{t('maintenances.dialog.description')}</p>
                {showAssetPicker && (
                    <ComboboxField id="asset_id" label={t('common.asset')} required value={form.data.asset_id}
                        options={assetOptions ?? []} onChange={(v) => form.setData('asset_id', v)} error={form.errors.asset_id} />
                )}
                <SelectField id="type" label={t('common.type')} required value={form.data.type} options={typeOptions}
                    onChange={(v) => form.setData('type', v)} error={form.errors.type} />
                <TextField id="title" label={t('common.title')} required value={form.data.title}
                    onChange={(v) => form.setData('title', v)} error={form.errors.title} />
                <ComboboxField id="supplier_id" label={t('common.supplier')} nullable value={form.data.supplier_id} options={suppliers}
                    onChange={(v) => form.setData('supplier_id', v)} error={form.errors.supplier_id} />
                <div className="grid grid-cols-2 gap-4">
                    <DateField id="start_date" label={t('maintenances.field.start_date')} required value={form.data.start_date}
                        onChange={(v) => form.setData('start_date', v)} error={form.errors.start_date} />
                    <DateField id="completion_date" label={t('maintenances.field.completion_date')} value={form.data.completion_date}
                        onChange={(v) => form.setData('completion_date', v)} error={form.errors.completion_date} />
                </div>
                <div className="space-y-2">
                    <div className="flex items-center gap-2">
                        <Checkbox id="is_warranty" value={form.data.is_warranty}
                            onValueChange={(c) => form.setData('is_warranty', c)} />
                        <Label htmlFor="is_warranty">{t('common.warranty')}</Label>
                    </div>
                    <FormError message={form.errors.is_warranty} />
                </div>
                <NumberField id="cost" label={t('common.cost')} min="0" value={form.data.cost}
                    onChange={(v) => form.setData('cost', v)} error={form.errors.cost} />
                <TextareaField id="notes" label={t('common.notes')} rows={3} value={form.data.notes}
                    onChange={(v) => form.setData('notes', v)} error={form.errors.notes} />
                <div className="flex justify-end gap-2 pt-2">
                    <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>{t('common.cancel')}</Button>
                    <Button type="submit" loading={form.processing}>{t('common.save')}</Button>
                </div>
            </form>
        </Dialog>
    );
}

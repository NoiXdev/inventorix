import { useEffect, useMemo } from 'react';
import { useForm } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { TextField } from '@/components/form/text-field';
import { DateField } from '@/components/form/date-field';
import { NumberField } from '@/components/form/number-field';
import { SelectField } from '@/components/form/select-field';
import { ComboboxField } from '@/components/form/combobox-field';
import { FormError } from '@/components/form/form-error';
import type { MaintenanceRow, Option } from './types';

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
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{editing ? 'Edit maintenance' : 'Add maintenance'}</DialogTitle>
                    <DialogDescription>Record maintenance work on an asset.</DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="space-y-4">
                    {showAssetPicker && (
                        <ComboboxField id="asset_id" label="Asset" required value={form.data.asset_id}
                            options={assetOptions ?? []} onChange={(v) => form.setData('asset_id', v)} error={form.errors.asset_id} />
                    )}
                    <SelectField id="type" label="Type" required value={form.data.type} options={typeOptions}
                        onChange={(v) => form.setData('type', v)} error={form.errors.type} />
                    <TextField id="title" label="Title" required value={form.data.title}
                        onChange={(v) => form.setData('title', v)} error={form.errors.title} />
                    <ComboboxField id="supplier_id" label="Supplier" nullable value={form.data.supplier_id} options={suppliers}
                        onChange={(v) => form.setData('supplier_id', v)} error={form.errors.supplier_id} />
                    <div className="grid grid-cols-2 gap-4">
                        <DateField id="start_date" label="Start date" required value={form.data.start_date}
                            onChange={(v) => form.setData('start_date', v)} error={form.errors.start_date} />
                        <DateField id="completion_date" label="Completion date" value={form.data.completion_date}
                            onChange={(v) => form.setData('completion_date', v)} error={form.errors.completion_date} />
                    </div>
                    <div className="space-y-2">
                        <div className="flex items-center gap-2">
                            <Checkbox id="is_warranty" checked={form.data.is_warranty}
                                onCheckedChange={(c) => form.setData('is_warranty', c === true)} />
                            <Label htmlFor="is_warranty">Warranty</Label>
                        </div>
                        <FormError message={form.errors.is_warranty} />
                    </div>
                    <NumberField id="cost" label="Cost" min="0" value={form.data.cost}
                        onChange={(v) => form.setData('cost', v)} error={form.errors.cost} />
                    <div className="space-y-2">
                        <Label htmlFor="notes">Notes</Label>
                        <Textarea id="notes" value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} />
                        <FormError message={form.errors.notes} />
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
                        <Button type="submit" disabled={form.processing}>Save</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

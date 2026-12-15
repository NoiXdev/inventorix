import { Link, useForm } from '@inertiajs/react';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Checkbox } from '@noix-dev/brix-react';
import AppLayout from '@/layouts/app-layout';
import { TextareaField } from '@/components/form/textarea-field';
import { SelectField } from '@/components/form/select-field';
import { ComboboxField } from '@/components/form/combobox-field';
import { DateField } from '@/components/form/date-field';
import { NumberField } from '@/components/form/number-field';
import { TextField } from '@/components/form/text-field';
import { FormError } from '@/components/form/form-error';
import { BulkAssetPicker, assetIdsError, type BulkAsset, type SkippedAsset } from '@/components/assets/bulk-asset-picker';
import { t } from '@/lib/i18n';

type Option = { value: string; label: string };

interface Props {
    availableAssets: BulkAsset[];
    preselectedIds: string[];
    skipped: SkippedAsset[];
    statusOptions: Option[];
    modelOptions: Option[];
    locationOptions: Option[];
    supplierOptions: Option[];
    maxAssets: number;
}

type Field = 'status_id' | 'model_id' | 'location_id' | 'rtd_location_id' | 'supplier_id' | 'purchase_date' | 'purchase_cost'
    | 'order_number' | 'warranty_months' | 'next_audit_date' | 'expected_checkin' | 'notes';

/** A field that may also be emptied: its "Clear" checkbox empties it on every asset. */
function Clearable({ field, label, cleared, onClear, children }: { field: Field; label: string; cleared: boolean; onClear: (field: Field, on: boolean) => void; children: React.ReactNode }) {
    return (
        <div className="space-y-1">
            {/* A disabled fieldset also keeps the keyboard out of a cleared field. */}
            <fieldset disabled={cleared} className={cleared ? 'opacity-50' : undefined}>{children}</fieldset>
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
                <Checkbox value={cleared} onValueChange={(v) => onClear(field, v)} aria-label={t('assets.bulk.clear_label', { label })} />
                {t('assets.bulk.clear_all')}
            </label>
        </div>
    );
}

/**
 * Edit several assets at once (Snipe-IT's bulk edit): a field left empty
 * stays as it is on each asset, "Clear" empties it.
 */
export default function BulkEdit({ availableAssets, preselectedIds, skipped, statusOptions, modelOptions, locationOptions, supplierOptions, maxAssets }: Props) {
    const YES_NO: Option[] = [{ value: '1', label: t('common.yes') }, { value: '0', label: t('common.no') }];
    const form = useForm({
        asset_ids: preselectedIds,
        status_id: '', model_id: '', location_id: '', rtd_location_id: '', supplier_id: '',
        purchase_date: '', purchase_cost: '', order_number: '', warranty_months: '',
        next_audit_date: '', expected_checkin: '', notes: '',
        requestable: '', archived: '', depreciate: '',
        clear: [] as Field[],
    });
    const count = form.data.asset_ids.length;
    const cleared = (f: Field) => form.data.clear.includes(f);
    const setClear = (f: Field, on: boolean) => {
        form.setData('clear', on ? [...form.data.clear.filter((x) => x !== f), f] : form.data.clear.filter((x) => x !== f));
        if (on) form.setData(f, '');
    };
    const set = (f: Field) => (v: string) => form.setData(f, v);
    const clearable = (f: Field, label: string, control: React.ReactNode) => (
        <Clearable field={f} label={label} cleared={cleared(f)} onClear={setClear}>{control}</Clearable>
    );

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.put('/app/assets/bulk-edit');
    };

    return (
        <AppLayout title={t('assets.bulk_edit')} breadcrumbs={[{ label: t('nav.item.assets'), href: '/app/assets' }, { label: t('assets.bulk_edit') }]}>
            <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[2fr_3fr]">
                <BulkAssetPicker
                    assets={availableAssets} value={form.data.asset_ids} onChange={(ids) => form.setData('asset_ids', ids)}
                    skipped={skipped} maxAssets={maxAssets} error={assetIdsError(form.errors)} showAssignee
                    description={t('assets.bulk.edit_description')}
                    notFoundHint={t('assets.bulk.edit_not_found')}
                />

                <Card className="h-fit">
                    <CardHeader>
                        <CardTitle>{t('assets.bulk.changes')}</CardTitle>
                        <CardDescription>{t('assets.bulk.changes_description')}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <SelectField id="status_id" label={t('common.status')} nullable options={statusOptions}
                                value={form.data.status_id} onChange={set('status_id')} error={form.errors.status_id} />
                            {clearable('model_id', t('common.model'), <ComboboxField id="model_id" label={t('common.model')} nullable options={modelOptions}
                                value={form.data.model_id} onChange={set('model_id')} error={form.errors.model_id} />)}
                            {clearable('location_id', t('common.location'), <ComboboxField id="location_id" label={t('common.location')} nullable options={locationOptions}
                                value={form.data.location_id} onChange={set('location_id')} error={form.errors.location_id} />)}
                            {clearable('rtd_location_id', t('assets.field.default_location'), <ComboboxField id="rtd_location_id" label={t('assets.field.default_location')} nullable options={locationOptions}
                                value={form.data.rtd_location_id} onChange={set('rtd_location_id')} error={form.errors.rtd_location_id} />)}
                            {clearable('supplier_id', t('common.supplier'), <ComboboxField id="supplier_id" label={t('common.supplier')} nullable options={supplierOptions}
                                value={form.data.supplier_id} onChange={set('supplier_id')} error={form.errors.supplier_id} />)}
                            {clearable('order_number', t('assets.field.order_number'), <TextField id="order_number" label={t('assets.field.order_number')}
                                value={form.data.order_number} onChange={set('order_number')} error={form.errors.order_number} />)}
                            {clearable('purchase_date', t('assets.field.purchase_date'), <DateField id="purchase_date" label={t('assets.field.purchase_date')}
                                value={form.data.purchase_date} onChange={set('purchase_date')} error={form.errors.purchase_date} />)}
                            {clearable('purchase_cost', t('assets.field.purchase_cost'), <NumberField id="purchase_cost" label={t('assets.field.purchase_cost')}
                                value={form.data.purchase_cost} onChange={set('purchase_cost')} error={form.errors.purchase_cost} />)}
                            {clearable('warranty_months', t('assets.form.warranty_months'), <NumberField id="warranty_months" label={t('assets.form.warranty_months')} step="1" min="0"
                                value={form.data.warranty_months} onChange={set('warranty_months')} error={form.errors.warranty_months} />)}
                            {clearable('next_audit_date', t('assets.field.next_audit'), <DateField id="next_audit_date" label={t('assets.field.next_audit')}
                                value={form.data.next_audit_date} onChange={set('next_audit_date')} error={form.errors.next_audit_date} />)}
                            {clearable('expected_checkin', t('assets.field.expected_checkin'), <DateField id="expected_checkin" label={t('assets.field.expected_checkin')}
                                value={form.data.expected_checkin} onChange={set('expected_checkin')} error={form.errors.expected_checkin} />)}
                        </div>
                        <div className="grid gap-4 sm:grid-cols-3">
                            <SelectField id="requestable" label={t('assets.field.requestable')} nullable options={YES_NO}
                                value={form.data.requestable} onChange={(v) => form.setData('requestable', v)} error={form.errors.requestable} />
                            <SelectField id="archived" label={t('assets.archived')} nullable options={YES_NO}
                                value={form.data.archived} onChange={(v) => form.setData('archived', v)} error={form.errors.archived} />
                            <SelectField id="depreciate" label={t('assets.field.depreciate')} nullable options={YES_NO}
                                value={form.data.depreciate} onChange={(v) => form.setData('depreciate', v)} error={form.errors.depreciate} />
                        </div>
                        {clearable('notes', t('common.notes'), <TextareaField id="notes" label={t('assets.bulk.notes_replace')} rows={3}
                            value={form.data.notes} onChange={set('notes')} error={form.errors.notes} />)}
                        <FormError message={(form.errors as Record<string, string>).changes} />
                        <div className="flex justify-end gap-2 pt-2">
                            <Button type="button" variant="ghost" asChild><Link href="/app/assets">{t('common.cancel')}</Link></Button>
                            <Button type="submit" loading={form.processing} disabled={count === 0 || count > maxAssets}>{t('assets.bulk.update')} {count || ''}</Button>
                        </div>
                    </CardContent>
                </Card>
            </form>
        </AppLayout>
    );
}

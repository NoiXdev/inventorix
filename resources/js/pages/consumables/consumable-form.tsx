import { useForm } from '@inertiajs/react';
import { TextField } from '@/components/form/text-field';
import { TextareaField } from '@/components/form/textarea-field';
import { NumberField } from '@/components/form/number-field';
import { ComboboxField } from '@/components/form/combobox-field';
import { SwitchField } from '@/components/form/switch-field';
import { FileField } from '@/components/form/file-field';
import { DateField } from '@/components/form/date-field';
import { FormPage, FormSection, saveBarState } from '@/components/page/form-page';
import { t } from '@/lib/i18n';
import type { BreadcrumbItem } from '@/types';

export type Option = { value: string; label: string };

export interface ConsumableOptions {
    categoryOptions: Option[];
    manufacturerOptions: Option[];
    supplierOptions: Option[];
    locationOptions: Option[];
}

export interface ConsumableInitial {
    id: string;
    name: string | null;
    category_id: string | null;
    manufacturer_id: string | null;
    model_number: string | null;
    item_no: string | null;
    purchase_date: string | null;
    order_number: string | null;
    location_id: string | null;
    supplier_id: string | null;
    qty: number;
    min_amt: number | null;
    purchase_cost: string | null;
    requestable: boolean;
    archived: boolean;
    notes: string | null;
    image_url: string | null;
}

interface Props {
    initial?: ConsumableInitial;
    options: ConsumableOptions;
    submitUrl: string;
    method: 'post' | 'put';
    title: string;
    breadcrumbs: BreadcrumbItem[];
    eyebrow: { label: string; href: string };
    cancelHref: string;
}

const BOOLEANS = ['requestable', 'archived', 'remove_image'] as const;

export function ConsumableForm({ initial, options, submitUrl, method, title, breadcrumbs, eyebrow, cancelHref }: Props) {
    const form = useForm({
        name: initial?.name ?? '',
        category_id: initial?.category_id ?? '',
        manufacturer_id: initial?.manufacturer_id ?? '',
        model_number: initial?.model_number ?? '',
        item_no: initial?.item_no ?? '',
        purchase_date: initial?.purchase_date ?? '',
        order_number: initial?.order_number ?? '',
        location_id: initial?.location_id ?? '',
        supplier_id: initial?.supplier_id ?? '',
        qty: String(initial?.qty ?? 0),
        min_amt: initial?.min_amt == null ? '' : String(initial.min_amt),
        purchase_cost: initial?.purchase_cost ?? '',
        requestable: initial?.requestable ?? false,
        archived: initial?.archived ?? false,
        notes: initial?.notes ?? '',
        image: null as File | null,
        remove_image: false,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        // Always POST with forceFormData: Inertia cannot send a file over PUT,
        // so an update is method-spoofed. Booleans go out as '1'/'0' so the
        // server's `boolean` rule matches whatever FormData serialisation does.
        form.transform((data) => ({
            ...data,
            ...Object.fromEntries(BOOLEANS.map((key) => [key, data[key] ? '1' : '0'])),
            ...(method === 'put' ? { _method: 'put' } : {}),
        }));

        form.post(submitUrl, { forceFormData: true });
    };

    const hasErrors = Object.keys(form.errors).length > 0;

    return (
        <FormPage title={title} breadcrumbs={breadcrumbs} eyebrow={eyebrow} cancelHref={cancelHref}
            onSubmit={submit} onDiscard={() => form.reset()}
            state={saveBarState({ processing: form.processing, isDirty: form.isDirty, hasErrors })}
            error={hasErrors ? t('common.form_has_errors') : undefined}>
            <FormSection title={t('common.general')}>
                <div className="md:col-span-2">
                    <TextField id="name" label={t('common.name')} required autoFocus
                        value={form.data.name} onChange={(v) => form.setData('name', v)} error={form.errors.name} />
                </div>
                <ComboboxField id="category_id" label={t('common.category')} nullable options={options.categoryOptions}
                    value={form.data.category_id} onChange={(v) => form.setData('category_id', v)} error={form.errors.category_id} />
                <ComboboxField id="manufacturer_id" label={t('common.manufacturer')} nullable options={options.manufacturerOptions}
                    value={form.data.manufacturer_id} onChange={(v) => form.setData('manufacturer_id', v)} error={form.errors.manufacturer_id} />
                <TextField id="model_number" label={t('stock.model_number')}
                    value={form.data.model_number} onChange={(v) => form.setData('model_number', v)} error={form.errors.model_number} />
                <TextField id="item_no" label={t('stock.item_number')}
                    value={form.data.item_no} onChange={(v) => form.setData('item_no', v)} error={form.errors.item_no} />
                <ComboboxField id="location_id" label={t('common.location')} nullable options={options.locationOptions}
                    value={form.data.location_id} onChange={(v) => form.setData('location_id', v)} error={form.errors.location_id} />
                <FileField id="image" label={t('common.image')}
                    value={form.data.image}
                    onChange={(file) => form.setData((d) => ({ ...d, image: file, remove_image: false }))}
                    accept="image/png,image/jpeg,image/webp"
                    hint={t('assets.form.image_hint')}
                    currentUrl={initial?.image_url ?? null}
                    currentRemoved={form.data.remove_image}
                    onRemoveCurrent={() => form.setData('remove_image', true)}
                    error={form.errors.image} />
            </FormSection>

            <FormSection title={t('stock.stock')} description={t('stock.stock_hint')}>
                <NumberField id="qty" label={t('common.quantity')} required step="1" min="0"
                    value={form.data.qty} onChange={(v) => form.setData('qty', v)} error={form.errors.qty} />
                <NumberField id="min_amt" label={t('stock.min_qty')} step="1" min="0"
                    value={form.data.min_amt} onChange={(v) => form.setData('min_amt', v)} error={form.errors.min_amt} />
                <SwitchField id="requestable" label={t('assets.field.requestable')}
                    description={t('consumables.requestable_desc')}
                    checked={form.data.requestable} onChange={(v) => form.setData('requestable', v)} error={form.errors.requestable} />
                <SwitchField id="archived" label={t('assets.archived')}
                    description={t('assets.form.archived_desc')}
                    checked={form.data.archived} onChange={(v) => form.setData('archived', v)} error={form.errors.archived} />
            </FormSection>

            <FormSection title={t('stock.purchasing')}>
                <ComboboxField id="supplier_id" label={t('common.supplier')} nullable options={options.supplierOptions}
                    value={form.data.supplier_id} onChange={(v) => form.setData('supplier_id', v)} error={form.errors.supplier_id} />
                <NumberField id="purchase_cost" label={t('assets.field.purchase_cost')} min="0"
                    value={form.data.purchase_cost} onChange={(v) => form.setData('purchase_cost', v)} error={form.errors.purchase_cost} />
                <DateField id="purchase_date" label={t('assets.field.purchase_date')}
                    value={form.data.purchase_date} onChange={(v) => form.setData('purchase_date', v)} error={form.errors.purchase_date} />
                <TextField id="order_number" label={t('assets.field.order_number')}
                    value={form.data.order_number} onChange={(v) => form.setData('order_number', v)} error={form.errors.order_number} />
            </FormSection>

            <FormSection title={t('common.notes')}>
                <div className="md:col-span-2">
                    <TextareaField id="notes" label={t('common.notes')} rows={5}
                        value={form.data.notes} onChange={(v) => form.setData('notes', v)} error={form.errors.notes} />
                </div>
            </FormSection>
        </FormPage>
    );
}

import { useForm } from '@inertiajs/react';
import { t } from '@/lib/i18n';
import { TextField } from '@/components/form/text-field';
import { NumberField } from '@/components/form/number-field';
import { SelectField } from '@/components/form/select-field';
import { FormPage, FormSection, saveBarState } from '@/components/page/form-page';
import type { BreadcrumbItem } from '@/types';
import { monthOptions, type Depreciation, type Option } from './types';

interface Props {
    initial?: Depreciation;
    typeOptions: Option[];
    submitUrl: string;
    method: 'post' | 'put';
    title: string;
    breadcrumbs: BreadcrumbItem[];
    eyebrow: { label: string; href: string };
    cancelHref: string;
}

export function DepreciationForm({ initial, typeOptions, submitUrl, method, title, breadcrumbs, eyebrow, cancelHref }: Props) {
    const form = useForm({
        name: initial?.name ?? '',
        months: initial ? String(initial.months) : '',
        depreciation_min: initial?.depreciation_min ?? '0',
        fiscal_year_start_month: initial ? String(initial.fiscal_year_start_month) : '1',
        rate_multiplier: initial?.rate_multiplier ?? '1',
        depreciation_type: initial?.depreciation_type ?? 'amount',
    });
    const isPercentage = form.data.depreciation_type === 'percentage';
    const submit = (e: React.FormEvent) => { e.preventDefault(); form.submit(method, submitUrl); };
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
                <NumberField id="months" label={t('depreciations.useful_life')} required step="1" min="1"
                    value={form.data.months} onChange={(v) => form.setData('months', v)} error={form.errors.months} />
                <SelectField id="fiscal_year_start_month" label={t('depreciations.fiscal_year_starts_in')} required options={monthOptions()}
                    value={form.data.fiscal_year_start_month} onChange={(v) => form.setData('fiscal_year_start_month', v)} error={form.errors.fiscal_year_start_month} />
                <NumberField id="rate_multiplier" label={t('depreciations.rate_multiplier')} required min="0.01"
                    value={form.data.rate_multiplier} onChange={(v) => form.setData('rate_multiplier', v)} error={form.errors.rate_multiplier} />
            </FormSection>

            <FormSection title={t('depreciations.floor_value')} description={t('depreciations.floor_value_description')}>
                <SelectField id="depreciation_type" label={t('depreciations.floor_value_type')} required options={typeOptions}
                    value={form.data.depreciation_type} onChange={(v) => form.setData('depreciation_type', v)} error={form.errors.depreciation_type} />
                <NumberField id="depreciation_min" label={isPercentage ? t('depreciations.floor_value_percent') : t('depreciations.floor_value')} required min="0" max={isPercentage ? '100' : undefined}
                    value={form.data.depreciation_min} onChange={(v) => form.setData('depreciation_min', v)} error={form.errors.depreciation_min} />
            </FormSection>
        </FormPage>
    );
}

import { useForm } from '@inertiajs/react';
import { t } from '@/lib/i18n';
import { Button } from '@noix-dev/brix-react';
import { TextField } from '@/components/form/text-field';
import { NumberField } from '@/components/form/number-field';
import { SelectField } from '@/components/form/select-field';
import { FormCard, FormCardContent, FormCardHeader } from '@/components/form/form-card';
import { monthOptions, type Depreciation, type Option } from './types';

interface Props { initial?: Depreciation; typeOptions: Option[]; submitUrl: string; method: 'post' | 'put'; }

export function DepreciationForm({ initial, typeOptions, submitUrl, method }: Props) {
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
    return (
        <form onSubmit={submit} className="space-y-6">
            <FormCard>
                <FormCardHeader title={t('common.general')} />
                <FormCardContent className="md:grid-cols-2">
                    <TextField id="name" label={t('common.name')} required autoFocus
                        value={form.data.name} onChange={(v) => form.setData('name', v)} error={form.errors.name} />
                    <NumberField id="months" label={t('depreciations.useful_life')} required step="1" min="1"
                        value={form.data.months} onChange={(v) => form.setData('months', v)} error={form.errors.months} />
                    <SelectField id="fiscal_year_start_month" label={t('depreciations.fiscal_year_starts_in')} required options={monthOptions()}
                        value={form.data.fiscal_year_start_month} onChange={(v) => form.setData('fiscal_year_start_month', v)} error={form.errors.fiscal_year_start_month} />
                    <NumberField id="rate_multiplier" label={t('depreciations.rate_multiplier')} required min="0.01"
                        value={form.data.rate_multiplier} onChange={(v) => form.setData('rate_multiplier', v)} error={form.errors.rate_multiplier} />
                </FormCardContent>
            </FormCard>
            <FormCard>
                <FormCardHeader title={t('depreciations.floor_value')} description={t('depreciations.floor_value_description')} />
                <FormCardContent className="md:grid-cols-2">
                    <SelectField id="depreciation_type" label={t('depreciations.floor_value_type')} required options={typeOptions}
                        value={form.data.depreciation_type} onChange={(v) => form.setData('depreciation_type', v)} error={form.errors.depreciation_type} />
                    <NumberField id="depreciation_min" label={isPercentage ? t('depreciations.floor_value_percent') : t('depreciations.floor_value')} required min="0" max={isPercentage ? '100' : undefined}
                        value={form.data.depreciation_min} onChange={(v) => form.setData('depreciation_min', v)} error={form.errors.depreciation_min} />
                </FormCardContent>
            </FormCard>
            <div className="flex gap-2">
                <Button type="submit" loading={form.processing}>{t('common.save')}</Button>
                <Button type="button" variant="ghost" onClick={() => history.back()}>{t('common.cancel')}</Button>
            </div>
        </form>
    );
}

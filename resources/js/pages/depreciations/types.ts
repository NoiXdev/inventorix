import { t } from '@/lib/i18n';

export interface Depreciation {
    id: string;
    name: string;
    months: number;
    depreciation_min: string;
    fiscal_year_start_month: number;
    rate_multiplier: string;
    depreciation_type: string;
}

export type Option = { value: string; label: string };

export const monthOptions = (): Option[] => [
    t('depreciations.month.january'), t('depreciations.month.february'), t('depreciations.month.march'),
    t('depreciations.month.april'), t('depreciations.month.may'), t('depreciations.month.june'),
    t('depreciations.month.july'), t('depreciations.month.august'), t('depreciations.month.september'),
    t('depreciations.month.october'), t('depreciations.month.november'), t('depreciations.month.december'),
].map((label, i) => ({ value: String(i + 1), label }));

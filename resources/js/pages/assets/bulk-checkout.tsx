import { useForm } from '@inertiajs/react';
import { FormPage, FormSection, saveBarState } from '@/components/page/form-page';
import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { CheckoutFields, checkoutDefaults, type CheckoutData, type CheckoutOptions } from '@/components/assets/checkout-dialogs';
import { BulkAssetPicker, assetIdsError, type BulkAsset, type SkippedAsset } from '@/components/assets/bulk-asset-picker';
import { t } from '@/lib/i18n';

export type { BulkAsset };

interface Props {
    /** Assets that can be checked out: unassigned, with a deployable status. */
    availableAssets: BulkAsset[];
    /** Selected in the asset list and available. */
    preselectedIds: string[];
    /** Selected in the asset list but not available, with why. */
    skipped: SkippedAsset[];
    checkoutOptions: CheckoutOptions;
    maxAssets: number;
}

export default function BulkCheckout({ availableAssets, preselectedIds, skipped, checkoutOptions, maxAssets }: Props) {
    const form = useForm<CheckoutData & { asset_ids: string[] }>({
        ...checkoutDefaults(checkoutOptions),
        asset_ids: preselectedIds,
    });
    const count = form.data.asset_ids.length;
    const tooMany = count > maxAssets;
    const eyebrow = useRecordEyebrow();
    const hasErrors = Object.keys(form.errors).length > 0;

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/app/assets/bulk-checkout');
    };

    return (
        <FormPage
            title={t('assets.bulk_checkout')} breadcrumbs={[{ label: t('nav.item.assets'), href: '/app/assets' }, { label: t('assets.bulk_checkout') }]}
            eyebrow={eyebrow} cancelHref="/app/assets" onSubmit={submit}
            state={saveBarState({ processing: form.processing, isDirty: false, hasErrors })}
            error={hasErrors ? t('assets.form.has_errors') : undefined}
            action={{ label: `${t('assets.checkout')} ${count || ''}`, disabled: count === 0 || tooMany }}
        >
            <FormSection title={t('common.assets')} description={t('assets.bulk.checkout_description')}>
                <BulkAssetPicker
                    bare
                    assets={availableAssets} value={form.data.asset_ids} onChange={(ids) => form.setData('asset_ids', ids)}
                    skipped={skipped} maxAssets={maxAssets} error={assetIdsError(form.errors)}
                    description={t('assets.bulk.checkout_description')}
                    notFoundHint={t('assets.bulk.checkout_not_found')}
                />
            </FormSection>

            <FormSection title={t('assets.field.check_out_to')} description={t('assets.bulk.checkout_card')}>
                <div className="space-y-4 md:col-span-2">
                    <CheckoutFields data={form.data} setData={form.setData} errors={form.errors} options={checkoutOptions} />
                </div>
            </FormSection>
        </FormPage>
    );
}

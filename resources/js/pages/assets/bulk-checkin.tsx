import { useForm } from '@inertiajs/react';
import { FormPage, FormSection, saveBarState } from '@/components/page/form-page';
import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { SelectField } from '@/components/form/select-field';
import { ComboboxField } from '@/components/form/combobox-field';
import { DateField } from '@/components/form/date-field';
import { TextareaField } from '@/components/form/textarea-field';
import { BulkAssetPicker, assetIdsError, type BulkAsset, type SkippedAsset } from '@/components/assets/bulk-asset-picker';
import { t } from '@/lib/i18n';

type Option = { value: string; label: string };

interface Props {
    /** Assets that are checked out. */
    availableAssets: BulkAsset[];
    preselectedIds: string[];
    skipped: SkippedAsset[];
    statusOptions: Option[];
    locationOptions: Option[];
    /** Preselected status (storage), as for a single check-in. */
    checkinStatusId: string;
    maxAssets: number;
}

const today = () => new Date().toISOString().slice(0, 10);

export default function BulkCheckin({ availableAssets, preselectedIds, skipped, statusOptions, locationOptions, checkinStatusId, maxAssets }: Props) {
    const form = useForm({
        asset_ids: preselectedIds,
        status_id: statusOptions.some((s) => s.value === checkinStatusId) ? checkinStatusId : '',
        location_id: '',
        checkin_at: today(),
        note: '',
    });
    const count = form.data.asset_ids.length;
    const eyebrow = useRecordEyebrow();
    const hasErrors = Object.keys(form.errors).length > 0;

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/app/assets/bulk-checkin');
    };

    return (
        <FormPage
            title={t('assets.bulk_checkin')} breadcrumbs={[{ label: t('nav.item.assets'), href: '/app/assets' }, { label: t('assets.bulk_checkin') }]}
            eyebrow={eyebrow} cancelHref="/app/assets" onSubmit={submit}
            state={saveBarState({ processing: form.processing, isDirty: false, hasErrors })}
            error={hasErrors ? t('assets.form.has_errors') : undefined}
            action={{ label: `${t('assets.checkin')} ${count || ''}`, disabled: count === 0 || count > maxAssets }}
        >
            <FormSection title={t('common.assets')} description={t('assets.bulk.checkin_description')}>
                <BulkAssetPicker
                    bare
                    assets={availableAssets} value={form.data.asset_ids} onChange={(ids) => form.setData('asset_ids', ids)}
                    skipped={skipped} maxAssets={maxAssets} error={assetIdsError(form.errors)} showAssignee
                    description={t('assets.bulk.checkin_description')}
                    notFoundHint={t('assets.bulk.checkin_not_found')}
                />
            </FormSection>

            <FormSection title={t('assets.checkin')} description={t('assets.bulk.checkin_card')}>
                <SelectField id="status_id" label={t('assets.status_keep')} nullable options={statusOptions}
                    value={form.data.status_id} onChange={(v) => form.setData('status_id', v)} error={form.errors.status_id} />
                <ComboboxField id="location_id" label={t('common.location')} nullable options={locationOptions}
                    value={form.data.location_id} onChange={(v) => form.setData('location_id', v)} error={form.errors.location_id}
                    hint={t('assets.bulk.checkin_location_hint')} />
                <DateField id="checkin_at" label={t('assets.checkin_date')} value={form.data.checkin_at}
                    onChange={(v) => form.setData('checkin_at', v)} error={form.errors.checkin_at} />
                <div className="md:col-span-2">
                    <TextareaField id="note" label={t('common.note')} rows={3} value={form.data.note}
                        onChange={(v) => form.setData('note', v)} error={form.errors.note} />
                </div>
            </FormSection>
        </FormPage>
    );
}

import { Link, useForm } from '@inertiajs/react';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@noix-dev/brix-react';
import AppLayout from '@/layouts/app-layout';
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

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/app/assets/bulk-checkin');
    };

    return (
        <AppLayout title={t('assets.bulk_checkin')} breadcrumbs={[{ label: t('nav.item.assets'), href: '/app/assets' }, { label: t('assets.bulk_checkin') }]}>
            <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[3fr_2fr]">
                <BulkAssetPicker
                    assets={availableAssets} value={form.data.asset_ids} onChange={(ids) => form.setData('asset_ids', ids)}
                    skipped={skipped} maxAssets={maxAssets} error={assetIdsError(form.errors)} showAssignee
                    description={t('assets.bulk.checkin_description')}
                    notFoundHint={t('assets.bulk.checkin_not_found')}
                />

                <Card className="h-fit">
                    <CardHeader>
                        <CardTitle>{t('assets.checkin')}</CardTitle>
                        <CardDescription>{t('assets.bulk.checkin_card')}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <SelectField id="status_id" label={t('assets.status_keep')} nullable options={statusOptions}
                            value={form.data.status_id} onChange={(v) => form.setData('status_id', v)} error={form.errors.status_id} />
                        <ComboboxField id="location_id" label={t('common.location')} nullable options={locationOptions}
                            value={form.data.location_id} onChange={(v) => form.setData('location_id', v)} error={form.errors.location_id}
                            hint={t('assets.bulk.checkin_location_hint')} />
                        <DateField id="checkin_at" label={t('assets.checkin_date')} value={form.data.checkin_at}
                            onChange={(v) => form.setData('checkin_at', v)} error={form.errors.checkin_at} />
                        <TextareaField id="note" label={t('common.note')} rows={3} value={form.data.note}
                            onChange={(v) => form.setData('note', v)} error={form.errors.note} />
                        <div className="flex justify-end gap-2 pt-2">
                            <Button type="button" variant="ghost" asChild><Link href="/app/assets">{t('common.cancel')}</Link></Button>
                            <Button type="submit" loading={form.processing} disabled={count === 0 || count > maxAssets}>{t('assets.checkin')} {count || ''}</Button>
                        </div>
                    </CardContent>
                </Card>
            </form>
        </AppLayout>
    );
}

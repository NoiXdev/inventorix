import type { ReactNode } from 'react';
import { Link } from '@inertiajs/react';
import { Lock } from 'lucide-react';
import {
    Badge, Button, Card, CardContent, CardHeader, CardTitle, DescriptionList, DetailLayout, Tabs,
    type DescriptionItem, type StateTone, type TabItem,
} from '@noix-dev/brix-react';
import AppLayout from '@/layouts/app-layout';
import { StatusBadge, type AssetStatus } from '@/components/assets/status-badge';
import { AssetQrCard } from '@/components/assets/asset-qr-card';
import { formatDate } from '@/lib/format';
import { AssetAttachments, type AttachmentItem } from '@/components/assets/asset-attachments';
import { AssetMaintenances } from '@/components/assets/asset-maintenances';
import type { MaintenanceRow, Option } from '@/components/maintenances/types';
import { AssetHistory, type HistoryEntry } from '@/components/assets/asset-history';
import { useCan } from '@/hooks/use-can';
import { CheckoutDialogs, type CheckoutOptions } from '@/components/assets/checkout-dialogs';
import { AuditDialog, type AuditOptions } from '@/components/assets/audit-dialog';
import { HeldLicenses, type HeldLicense } from '@/components/licenses/held-licenses';
import { HeldAccessories, type HeldAccessory } from '@/components/accessories/held-accessories';
import { InstalledComponents, type InstalledComponent } from '@/components/components/installed-components';
import { t, tc } from '@/lib/i18n';

interface AssetDetail {
    id: string; name: string | null; asset_tag: string | null; status: AssetStatus | null;
    category_name: string | null; manufacturer_name: string | null; model_name: string | null;
    assignee: { type: 'user' | 'location' | 'asset'; name: string; url: string | null } | null;
    location_name: string | null; rtd_location_name: string | null; supplier_name: string | null; serial: string | null;
    purchase_date: string | null; purchase_cost: string | null; order_number: string | null;
    warranty_months: number | null; warranty_end: string | null;
    asset_eol_date: string | null; eol_explicit: boolean; depreciate: boolean | null;
    physical: boolean; requestable: boolean; byod: boolean | null; archived: boolean;
    notes: string | null; image_url: string | null;
    last_checkout: string | null; last_checkin: string | null; expected_checkin: string | null;
    /** pending / accepted / declined when the category requires acceptance. */
    accepted?: string | null;
    last_audit_date: string | null; next_audit_date: string | null;
    checkout_counter: number; checkin_counter: number; requests_counter: number;
    tags: string[]; maintenancesCount?: number; created_at: string | null; updated_at: string | null;
}

function assigneeLabel(type: 'user' | 'location' | 'asset'): string {
    return type === 'user' ? t('common.user') : type === 'location' ? t('common.location') : t('common.asset');
}
const yesNo = (v: boolean | null) => (v ? t('common.yes') : t('common.no'));

interface Props {
    asset: AssetDetail;
    attachments: AttachmentItem[];
    attachmentCategoryOptions: { value: string; label: string }[];
    /** Absent without maintenances.view. */
    maintenances?: MaintenanceRow[];
    maintenanceTotalCost?: string;
    /** Present with maintenances.create or .edit. */
    maintenanceTypeOptions?: Option[];
    supplierOptions?: Option[];
    history: HistoryEntry[];
    customFields: { name: string; value: string | null; encrypted: boolean }[];
    checkoutBlocker: string | null;
    checkoutOptions?: CheckoutOptions;
    auditOptions?: AuditOptions | null;
    /** License seats on this asset; null without licenses.view. */
    licenses?: HeldLicense[] | null;
    /** Accessories checked out to this asset; null without accessories.view. */
    accessories?: HeldAccessory[] | null;
    /** Components installed in this asset; null without components.view. */
    components?: InstalledComponent[] | null;
}

/** A fact whose value is drawn by the page (a link, badges, a multi-line text) rather than as text. */
type Fact = DescriptionItem & { node?: ReactNode };

/** A titled card of facts. A fact with a `node` is drawn as that node; one without falls back to its text. */
function Facts({ title, items, columns = 3 }: { title?: string; items: Fact[]; columns?: 1 | 2 | 3 }) {
    return (
        <Card>
            {title && <CardHeader><CardTitle>{title}</CardTitle></CardHeader>}
            <CardContent>
                <DescriptionList items={items} columns={columns} value={(item) => (item as Fact).node} />
            </CardContent>
        </Card>
    );
}

function acceptanceFor(state: string): { label: string; tone: StateTone } {
    if (state === 'accepted') return { label: t('acceptance.status.accepted'), tone: 'success' };
    if (state === 'declined') return { label: t('acceptance.status.declined'), tone: 'danger' };
    return { label: t('acceptance.status.pending'), tone: 'warning' };
}

export default function ShowAsset({ asset, attachments, attachmentCategoryOptions, maintenances = [], maintenanceTotalCost = '0.00', maintenanceTypeOptions = [], supplierOptions = [], history, customFields = [], checkoutBlocker, checkoutOptions, auditOptions, licenses, accessories, components }: Props) {
    const can = useCan();
    const canCheckout = asset.assignee !== null ? can('assets.checkin') : can('assets.checkout');
    const showMaintenances = can('maintenances.view');

    const assignee = asset.assignee ? (
        <span>
            <span className="text-muted-foreground">{assigneeLabel(asset.assignee.type)}: </span>
            {asset.assignee.url ? <Link href={asset.assignee.url} className="hover:underline">{asset.assignee.name}</Link> : asset.assignee.name}
        </span>
    ) : undefined;
    const acceptance = asset.accepted ? acceptanceFor(asset.accepted) : null;

    const qrItem = {
        uuid: asset.id,
        ...(asset.model_name ? { metadata: {
            modelName: asset.model_name,
            ...(asset.serial ? { serial: asset.serial } : {}),
            ...(asset.manufacturer_name ? { manufacturer: asset.manufacturer_name } : {}),
            ...(asset.created_at ? { createdAt: formatDate(asset.created_at.slice(0, 10)) } : {}),
        } } : {}),
    };

    const summary = (
        <div className="space-y-4">
        <Card>
            <CardContent className="space-y-4">
                {asset.image_url && <img src={asset.image_url} alt="" className="h-32 w-full rounded-md border object-contain" />}
                <DescriptionList
                    items={[
                        { key: 'status', label: t('common.status'), value: asset.status?.name ?? null },
                        { key: 'asset_tag', label: t('assets.field.asset_tag'), value: asset.asset_tag, copy: asset.asset_tag !== null },
                        { key: 'assigned_to', label: t('assets.field.assigned_to'), value: asset.assignee?.name ?? null },
                        { key: 'location', label: t('common.location'), value: asset.location_name },
                    ]}
                    value={(item) => (item.key === 'status' && asset.status ? <StatusBadge status={asset.status} />
                        : item.key === 'assigned_to' ? assignee : undefined)}
                />
            </CardContent>
        </Card>
        <AssetQrCard item={qrItem} />
        </div>
    );

    const general = (
        <div className="space-y-4">
            <Facts title={t('common.details')} items={[
                { label: t('common.serial'), value: asset.serial },
                { label: t('common.category'), value: asset.category_name },
                { label: t('assets.field.manufacturer'), value: asset.manufacturer_name },
                { label: t('common.model'), value: asset.model_name },
                { label: t('assets.field.default_location'), value: asset.rtd_location_name },
                { label: t('assets.field.requestable'), value: yesNo(asset.requestable) },
                {
                    label: t('assets.field.tags'), value: asset.tags.join(', ') || null,
                    node: asset.tags.length ? <span className="flex flex-wrap gap-1">{asset.tags.map((tag) => <Badge key={tag}>{tag}</Badge>)}</span> : undefined,
                },
                { label: t('assets.field.created'), value: asset.created_at },
                { label: t('assets.field.updated'), value: asset.updated_at },
            ]} />
            <Facts title={t('assets.section.purchase')} items={[
                { label: t('common.supplier'), value: asset.supplier_name },
                { label: t('assets.field.order_number'), value: asset.order_number },
                { label: t('assets.field.purchase_date'), value: asset.purchase_date },
                { label: t('assets.field.purchase_cost'), value: asset.purchase_cost },
                {
                    label: t('common.warranty'),
                    value: asset.warranty_months != null
                        ? (asset.warranty_end
                            ? t('assets.warranty_months_until', { months: tc('assets.warranty_months', asset.warranty_months), date: asset.warranty_end })
                            : tc('assets.warranty_months', asset.warranty_months))
                        : null,
                },
                { label: t('assets.field.depreciate'), value: yesNo(asset.depreciate) },
                { label: t('assets.field.eol_date'), value: asset.asset_eol_date ? `${asset.asset_eol_date}${asset.eol_explicit ? t('assets.eol_by_hand') : ''}` : null },
                { label: t('assets.field.last_audit'), value: asset.last_audit_date },
                { label: t('assets.field.next_audit'), value: asset.next_audit_date },
                { label: t('assets.field.physical'), value: yesNo(asset.physical) },
                { label: t('assets.field.byod'), value: yesNo(asset.byod) },
            ]} />
            <Facts title={t('assets.section.checkouts')} items={[
                { label: t('assets.field.last_checkout'), value: asset.last_checkout },
                { label: t('assets.field.last_checkin'), value: asset.last_checkin },
                { label: t('assets.field.expected_checkin'), value: asset.expected_checkin },
                ...(acceptance ? [{ label: t('assets.field.acceptance'), value: acceptance.label, node: <Badge tone={acceptance.tone}>{acceptance.label}</Badge> }] : []),
                { label: t('assets.field.checkouts'), value: asset.checkout_counter },
                { label: t('assets.field.checkins'), value: asset.checkin_counter },
                { label: t('assets.field.requests'), value: asset.requests_counter },
            ]} />
            {asset.notes && (
                <Facts columns={1} items={[
                    { label: t('common.notes'), value: asset.notes, node: <span className="min-w-0 break-words whitespace-pre-line">{asset.notes}</span> },
                ]} />
            )}
            {customFields.length > 0 && (
                <Facts title={t('assets.section.custom_fields')} items={customFields.map((f) => ({
                    key: f.name,
                    label: f.name,
                    value: f.value,
                    node: f.encrypted || f.value !== null ? (
                        <span className="min-w-0 break-words whitespace-pre-line">
                            {f.encrypted && <Lock className="mr-1 inline h-3 w-3 align-baseline text-muted-foreground" aria-label={t('assets.encrypted')} />}
                            {f.value ?? '—'}
                        </span>
                    ) : undefined,
                }))} />
            )}
        </div>
    );

    const tabs: TabItem[] = [
        { value: 'general', label: t('assets.tab.general') },
        { value: 'attachments', label: t('assets.tab.attachments') },
        ...(showMaintenances ? [{ value: 'maintenances', label: t('assets.tab_count', { label: t('nav.item.maintenances'), count: asset.maintenancesCount ?? maintenances.length }) }] : []),
        ...(licenses ? [{ value: 'licenses', label: t('assets.tab_count', { label: t('nav.item.licenses'), count: licenses.length }) }] : []),
        ...(accessories ? [{ value: 'accessories', label: t('assets.tab_count', { label: t('nav.item.accessories'), count: accessories.length }) }] : []),
        ...(components ? [{ value: 'components', label: t('assets.tab_count', { label: t('nav.item.components'), count: components.length }) }] : []),
        { value: 'history', label: t('assets.tab.history') },
    ];

    return (
        <AppLayout
            title={asset.name ?? asset.model_name ?? t('common.asset')}
            breadcrumbs={[{ label: t('nav.item.assets'), href: '/app/assets' }, { label: asset.name ?? asset.asset_tag ?? asset.serial ?? t('common.asset') }]}
            badges={asset.archived ? <Badge>{t('assets.archived')}</Badge> : undefined}
            actions={(
                <>
                    {can('assets.audit') && <AuditDialog assetId={asset.id} locationName={asset.location_name} options={auditOptions} />}
                    {canCheckout && <CheckoutDialogs assetId={asset.id} checkedOut={asset.assignee !== null} blocker={checkoutBlocker} options={checkoutOptions} />}
                    {can('assets.edit') && <Button asChild><Link href={`/app/assets/${asset.id}/edit`}>{t('common.edit')}</Link></Button>}
                </>
            )}
        >
            <DetailLayout nav={summary}>
                <Tabs
                    className="gap-4"
                    listLabel={t('assets.sections')}
                    items={tabs}
                    defaultValue="general"
                    panels={{
                        general,
                        attachments: <AssetAttachments assetId={asset.id} attachments={attachments} categoryOptions={attachmentCategoryOptions} />,
                        ...(showMaintenances ? {
                            maintenances: (
                                <AssetMaintenances assetId={asset.id} maintenances={maintenances} totalCost={maintenanceTotalCost}
                                    typeOptions={maintenanceTypeOptions} supplierOptions={supplierOptions} />
                            ),
                        } : {}),
                        ...(licenses ? { licenses: <HeldLicenses licenses={licenses} empty={t('assets.empty.licenses')} /> } : {}),
                        ...(accessories ? { accessories: <HeldAccessories accessories={accessories} empty={t('assets.empty.accessories')} /> } : {}),
                        ...(components ? { components: <InstalledComponents components={components} empty={t('assets.empty.components')} /> } : {}),
                        history: <AssetHistory history={history} />,
                    }}
                />
            </DetailLayout>
        </AppLayout>
    );
}

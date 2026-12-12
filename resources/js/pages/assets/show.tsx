import type { ReactNode } from 'react';
import { Link } from '@inertiajs/react';
import { Lock } from 'lucide-react';
import {
    Badge, Button, Card, CardContent, CardHeader, CardTitle, DescriptionList, DetailLayout, Tabs,
    type DescriptionItem, type StateTone, type TabItem,
} from '@noix-dev/brix-react';
import AppLayout from '@/layouts/app-layout';
import { StatusBadge, type AssetStatus } from '@/components/assets/status-badge';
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

const ASSIGNEE_LABELS = { user: 'User', location: 'Location', asset: 'Asset' } as const;
const yesNo = (v: boolean | null) => (v ? 'Yes' : 'No');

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

const ACCEPTANCE: Record<string, { label: string; tone: StateTone }> = {
    accepted: { label: 'Accepted', tone: 'success' },
    declined: { label: 'Declined', tone: 'danger' },
    pending: { label: 'Pending', tone: 'warning' },
};

export default function ShowAsset({ asset, attachments, attachmentCategoryOptions, maintenances = [], maintenanceTotalCost = '0.00', maintenanceTypeOptions = [], supplierOptions = [], history, customFields = [], checkoutBlocker, checkoutOptions, auditOptions, licenses, accessories, components }: Props) {
    const can = useCan();
    const canCheckout = asset.assignee !== null ? can('assets.checkin') : can('assets.checkout');
    const showMaintenances = can('maintenances.view');

    const assignee = asset.assignee ? (
        <span>
            <span className="text-muted-foreground">{ASSIGNEE_LABELS[asset.assignee.type]}: </span>
            {asset.assignee.url ? <Link href={asset.assignee.url} className="hover:underline">{asset.assignee.name}</Link> : asset.assignee.name}
        </span>
    ) : undefined;
    const acceptance = asset.accepted ? (ACCEPTANCE[asset.accepted] ?? ACCEPTANCE.pending) : null;

    const summary = (
        <Card>
            <CardContent className="space-y-4">
                {asset.image_url && <img src={asset.image_url} alt="" className="h-32 w-full rounded-md border object-contain" />}
                <DescriptionList
                    items={[
                        { label: 'Status', value: asset.status?.name ?? null },
                        { label: 'Asset tag', value: asset.asset_tag, copy: asset.asset_tag !== null },
                        { label: 'Assigned to', value: asset.assignee?.name ?? null },
                        { label: 'Location', value: asset.location_name },
                    ]}
                    value={(item) => (item.label === 'Status' && asset.status ? <StatusBadge status={asset.status} />
                        : item.label === 'Assigned to' ? assignee : undefined)}
                />
            </CardContent>
        </Card>
    );

    const general = (
        <div className="space-y-4">
            <Facts title="Details" items={[
                { label: 'Serial', value: asset.serial },
                { label: 'Category', value: asset.category_name },
                { label: 'Manufacturer', value: asset.manufacturer_name },
                { label: 'Model', value: asset.model_name },
                { label: 'Default location', value: asset.rtd_location_name },
                { label: 'Requestable', value: yesNo(asset.requestable) },
                {
                    label: 'Tags', value: asset.tags.join(', ') || null,
                    node: asset.tags.length ? <span className="flex flex-wrap gap-1">{asset.tags.map((t) => <Badge key={t}>{t}</Badge>)}</span> : undefined,
                },
                { label: 'Created', value: asset.created_at },
                { label: 'Updated', value: asset.updated_at },
            ]} />
            <Facts title="Purchase & lifecycle" items={[
                { label: 'Supplier', value: asset.supplier_name },
                { label: 'Order number', value: asset.order_number },
                { label: 'Purchase date', value: asset.purchase_date },
                { label: 'Purchase cost', value: asset.purchase_cost },
                {
                    label: 'Warranty',
                    value: asset.warranty_months != null ? `${asset.warranty_months} months${asset.warranty_end ? ` (until ${asset.warranty_end})` : ''}` : null,
                },
                { label: 'Depreciate', value: yesNo(asset.depreciate) },
                { label: 'EOL date', value: asset.asset_eol_date ? `${asset.asset_eol_date}${asset.eol_explicit ? ' (set by hand)' : ''}` : null },
                { label: 'Last audit', value: asset.last_audit_date },
                { label: 'Next audit', value: asset.next_audit_date },
                { label: 'Physical', value: yesNo(asset.physical) },
                { label: 'BYOD', value: yesNo(asset.byod) },
            ]} />
            <Facts title="Check-outs" items={[
                { label: 'Last checkout', value: asset.last_checkout },
                { label: 'Last check-in', value: asset.last_checkin },
                { label: 'Expected check-in', value: asset.expected_checkin },
                ...(acceptance ? [{ label: 'Acceptance', value: acceptance.label, node: <Badge tone={acceptance.tone}>{acceptance.label}</Badge> }] : []),
                { label: 'Checkouts', value: asset.checkout_counter },
                { label: 'Check-ins', value: asset.checkin_counter },
                { label: 'Requests', value: asset.requests_counter },
            ]} />
            {asset.notes && (
                <Facts columns={1} items={[
                    { label: 'Notes', value: asset.notes, node: <span className="min-w-0 break-words whitespace-pre-line">{asset.notes}</span> },
                ]} />
            )}
            {customFields.length > 0 && (
                <Facts title="Custom fields" items={customFields.map((f) => ({
                    key: f.name,
                    label: f.name,
                    value: f.value,
                    node: f.encrypted || f.value !== null ? (
                        <span className="min-w-0 break-words whitespace-pre-line">
                            {f.encrypted && <Lock className="mr-1 inline h-3 w-3 align-baseline text-muted-foreground" aria-label="Encrypted" />}
                            {f.value ?? '—'}
                        </span>
                    ) : undefined,
                }))} />
            )}
        </div>
    );

    const tabs: TabItem[] = [
        { value: 'general', label: 'General' },
        { value: 'attachments', label: 'Attachments' },
        ...(showMaintenances ? [{ value: 'maintenances', label: `Maintenances (${asset.maintenancesCount ?? maintenances.length})` }] : []),
        ...(licenses ? [{ value: 'licenses', label: `Licenses (${licenses.length})` }] : []),
        ...(accessories ? [{ value: 'accessories', label: `Accessories (${accessories.length})` }] : []),
        ...(components ? [{ value: 'components', label: `Components (${components.length})` }] : []),
        { value: 'history', label: 'History' },
    ];

    return (
        <AppLayout
            title={asset.name ?? asset.model_name ?? 'Asset'}
            breadcrumbs={[{ label: 'Assets', href: '/app/assets' }, { label: asset.name ?? asset.asset_tag ?? asset.serial ?? 'Asset' }]}
            badges={asset.archived ? <Badge>Archived</Badge> : undefined}
            actions={(
                <>
                    {can('assets.audit') && <AuditDialog assetId={asset.id} locationName={asset.location_name} options={auditOptions} />}
                    {canCheckout && <CheckoutDialogs assetId={asset.id} checkedOut={asset.assignee !== null} blocker={checkoutBlocker} options={checkoutOptions} />}
                    {can('assets.edit') && <Button asChild><Link href={`/app/assets/${asset.id}/edit`}>Edit</Link></Button>}
                </>
            )}
        >
            <DetailLayout nav={summary}>
                <Tabs
                    className="gap-4"
                    listLabel="Asset sections"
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
                        ...(licenses ? { licenses: <HeldLicenses licenses={licenses} empty="No license seats are checked out to this asset." /> } : {}),
                        ...(accessories ? { accessories: <HeldAccessories accessories={accessories} empty="No accessories are checked out to this asset." /> } : {}),
                        ...(components ? { components: <InstalledComponents components={components} empty="No components are installed in this asset." /> } : {}),
                        history: <AssetHistory history={history} />,
                    }}
                />
            </DetailLayout>
        </AppLayout>
    );
}

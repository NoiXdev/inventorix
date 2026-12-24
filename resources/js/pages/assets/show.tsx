import { useState, type ReactNode } from 'react';
import { Link } from '@inertiajs/react';
import { Lock, QrCode } from 'lucide-react';
import {
    Badge, Button, DescriptionList, RecordAvatar,
    type DescriptionItem, type StateTone,
} from '@noix-dev/brix-react';
import { DetailPage, StatusBand, type DetailTab } from '@/components/page/detail-page';
import { StatusBadge, type AssetStatus } from '@/components/assets/status-badge';
import { QrPrintModal } from '@/components/qr-print/qr-print-modal';
import { formatDate } from '@/lib/format';
import { assetSignals, type SignalWindows } from '@/lib/signals';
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
import { firstFilled } from '@/lib/text';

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
    /** The warning windows of the signal row, in days. */
    signalWindows: SignalWindows;
}

/** A fact whose value is drawn by the page (a link, badges, a multi-line text) rather than as text. */
type Fact = DescriptionItem & { node?: ReactNode };

/** One titled group of the overview grid. A fact with a `node` is drawn as that node; one without falls back to its text. */
function FactGroup({ title, items }: { title: string; items: Fact[] }) {
    return (
        <section data-slot="overview-group" className="min-w-0">
            <h2 className="text-brand-ink mb-2 text-[10.5px] font-bold tracking-[0.08em] uppercase">{title}</h2>
            <DescriptionList layout="columns" items={items} value={(item) => (item as Fact).node} />
        </section>
    );
}

function acceptanceFor(state: string): { label: string; tone: StateTone } {
    if (state === 'accepted') return { label: t('acceptance.status.accepted'), tone: 'success' };
    if (state === 'declined') return { label: t('acceptance.status.declined'), tone: 'danger' };
    return { label: t('acceptance.status.pending'), tone: 'warning' };
}

/** The first letters of the first two words, for the avatar of a record without a picture. */
function initialsOf(title: string): string {
    return title.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => [...word][0]).join('').toUpperCase();
}

/** The browser's own calendar day as yyyy-mm-dd; `toISOString()` would give the UTC day. */
function localToday(): string {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** A translated line with `node` drawn where its `:placeholder` stands. */
function withNode(line: string, placeholder: string, node: ReactNode): ReactNode {
    const at = line.indexOf(`:${placeholder}`);
    if (at < 0) return line;
    return <>{line.slice(0, at)}{node}{line.slice(at + placeholder.length + 1)}</>;
}

const ACCEPTANCE_EVENTS = new Set(['accepted', 'declined']);

export default function ShowAsset({ asset, attachments, attachmentCategoryOptions, maintenances = [], maintenanceTotalCost = '0.00', maintenanceTypeOptions = [], supplierOptions = [], history, customFields = [], checkoutBlocker, checkoutOptions, auditOptions, licenses, accessories, components, signalWindows }: Props) {
    const can = useCan();
    const [printing, setPrinting] = useState(false);
    const canCheckout = asset.assignee !== null ? can('assets.checkin') : can('assets.checkout');
    const showMaintenances = can('maintenances.view');

    const title = firstFilled(asset.name, asset.model_name, asset.asset_tag) ?? t('common.asset');
    const tag = firstFilled(asset.asset_tag);
    const acceptance = asset.accepted ? acceptanceFor(asset.accepted) : null;

    const assigneeName = asset.assignee
        ? (asset.assignee.url ? <Link href={asset.assignee.url} className="font-semibold hover:underline">{asset.assignee.name}</Link> : <b>{asset.assignee.name}</b>)
        : null;
    const assignee = asset.assignee ? (
        <span>
            <span className="text-muted-foreground">{assigneeLabel(asset.assignee.type)}: </span>
            {asset.assignee.url ? <Link href={asset.assignee.url} className="hover:underline">{asset.assignee.name}</Link> : asset.assignee.name}
        </span>
    ) : undefined;

    const qrItem = {
        uuid: asset.id,
        ...(asset.model_name ? { metadata: {
            modelName: asset.model_name,
            ...(asset.serial ? { serial: asset.serial } : {}),
            ...(asset.manufacturer_name ? { manufacturer: asset.manufacturer_name } : {}),
            ...(asset.created_at ? { createdAt: formatDate(asset.created_at.slice(0, 10)) } : {}),
        } } : {}),
    };

    const state = asset.assignee ? (
        <>
            {withNode(
                asset.last_checkout
                    ? t('assets.band.checked_out_since', { date: formatDate(asset.last_checkout.slice(0, 10)) })
                    : t('assets.band.checked_out'),
                'assignee',
                assigneeName,
            )}
            {asset.expected_checkin && (
                <span className="text-muted-foreground">{' · '}{t('assets.band.expected_checkin', { date: formatDate(asset.expected_checkin) })}</span>
            )}
        </>
    ) : (asset.location_name ?? t('assets.band.no_location'));

    const bandActions = (can('assets.audit') || canCheckout) ? (
        <>
            {can('assets.audit') && <AuditDialog assetId={asset.id} locationName={asset.location_name} options={auditOptions} />}
            {canCheckout && <CheckoutDialogs assetId={asset.id} checkedOut={asset.assignee !== null} blocker={checkoutBlocker} options={checkoutOptions} />}
        </>
    ) : undefined;

    // As the server's due rules (AssetDue): an archived asset, or one with an archived status, is never due
    // for audit or check-in, and only a checked-out asset can be due back. Warranty is not filtered.
    const auditable = !asset.archived && asset.status?.type !== 'archived';
    const signals = assetSignals(
        {
            nextAuditDate: auditable ? asset.next_audit_date : null,
            expectedCheckin: auditable && asset.assignee ? asset.expected_checkin : null,
            warrantyEnd: asset.warranty_end,
        },
        signalWindows,
        localToday(),
    );

    const overview = (
        <div className="space-y-6">
            <div className="grid gap-x-8 gap-y-5 lg:grid-cols-2">
                <FactGroup title={t('assets.group.general')} items={[
                    { label: t('assets.field.asset_tag'), value: asset.asset_tag, copy: asset.asset_tag !== null },
                    { label: t('common.serial'), value: asset.serial },
                    { label: t('common.category'), value: asset.category_name },
                    { label: t('assets.field.manufacturer'), value: asset.manufacturer_name },
                    { label: t('common.model'), value: asset.model_name },
                    {
                        label: t('assets.field.tags'), value: asset.tags.join(', ') || null,
                        node: asset.tags.length ? <span className="flex flex-wrap gap-1">{asset.tags.map((tagName) => <Badge key={tagName}>{tagName}</Badge>)}</span> : undefined,
                    },
                    { label: t('assets.field.requestable'), value: yesNo(asset.requestable) },
                    { label: t('assets.field.physical'), value: yesNo(asset.physical) },
                    { label: t('assets.field.byod'), value: yesNo(asset.byod) },
                    { label: t('assets.field.created'), value: asset.created_at },
                    { label: t('assets.field.updated'), value: asset.updated_at },
                ]} />
                <FactGroup title={t('assets.group.assignment')} items={[
                    { label: t('assets.field.assigned_to'), value: asset.assignee?.name ?? null, node: assignee },
                    { label: t('common.location'), value: asset.location_name },
                    { label: t('assets.field.default_location'), value: asset.rtd_location_name },
                    { label: t('assets.field.last_checkout'), value: asset.last_checkout },
                    { label: t('assets.field.last_checkin'), value: asset.last_checkin },
                    { label: t('assets.field.expected_checkin'), value: asset.expected_checkin },
                    ...(acceptance ? [{ label: t('assets.field.acceptance'), value: acceptance.label, node: <Badge tone={acceptance.tone}>{acceptance.label}</Badge> }] : []),
                    { label: t('assets.field.checkouts'), value: asset.checkout_counter },
                    { label: t('assets.field.checkins'), value: asset.checkin_counter },
                    { label: t('assets.field.requests'), value: asset.requests_counter },
                    { label: t('assets.field.last_audit'), value: asset.last_audit_date },
                    { label: t('assets.field.next_audit'), value: asset.next_audit_date },
                ]} />
                <FactGroup title={t('assets.group.purchase')} items={[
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
                ]} />
                {customFields.length > 0 && (
                    <FactGroup title={t('assets.section.custom_fields')} items={customFields.map((f) => ({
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
            {asset.notes && (
                <DescriptionList items={[
                    { label: t('common.notes'), value: asset.notes },
                ]} value={() => <span className="min-w-0 break-words whitespace-pre-line">{asset.notes}</span>} />
            )}
        </div>
    );

    const tabs: DetailTab[] = [
        { value: 'overview', label: t('assets.tab.overview'), panel: overview },
        ...(accessories ? [{ value: 'accessories', label: t('nav.item.accessories'), count: accessories.length, panel: <HeldAccessories accessories={accessories} empty={t('assets.empty.accessories')} /> }] : []),
        ...(licenses ? [{ value: 'licenses', label: t('nav.item.licenses'), count: licenses.length, panel: <HeldLicenses licenses={licenses} empty={t('assets.empty.licenses')} /> }] : []),
        ...(components ? [{ value: 'components', label: t('nav.item.components'), count: components.length, panel: <InstalledComponents components={components} empty={t('assets.empty.components')} /> }] : []),
        {
            value: 'attachments', label: t('assets.tab.attachments'), count: attachments.length,
            panel: <AssetAttachments assetId={asset.id} attachments={attachments} categoryOptions={attachmentCategoryOptions} />,
        },
    ];

    const acceptances = history.filter((entry) => ACCEPTANCE_EVENTS.has(entry.event));
    const activity: DetailTab[] = [
        { value: 'history', label: t('assets.tab.history'), count: history.length, panel: <AssetHistory history={history} /> },
        ...(showMaintenances ? [{
            value: 'maintenances', label: t('nav.item.maintenances'), count: asset.maintenancesCount ?? maintenances.length,
            panel: (
                <AssetMaintenances assetId={asset.id} maintenances={maintenances} totalCost={maintenanceTotalCost}
                    typeOptions={maintenanceTypeOptions} supplierOptions={supplierOptions} />
            ),
        }] : []),
        ...(acceptances.length > 0 ? [{ value: 'acceptances', label: t('nav.item.acceptances'), count: acceptances.length, panel: <AssetHistory history={acceptances} label={t('nav.item.acceptances')} /> }] : []),
    ];

    return (
        <>
            <DetailPage
                title={title}
                breadcrumbs={[{ label: t('nav.item.assets'), href: '/app/assets' }, { label: firstFilled(asset.name, asset.asset_tag, asset.serial) ?? t('common.asset') }]}
                eyebrow={{ label: tag ? `${t('nav.item.assets')} · ${tag}` : t('nav.item.assets'), href: '/app/assets' }}
                leading={<RecordAvatar src={asset.image_url} initials={initialsOf(title)} />}
                badges={(
                    <>
                        {asset.status && <StatusBadge status={asset.status} />}
                        {asset.archived && <Badge>{t('assets.archived')}</Badge>}
                        {acceptance && asset.accepted !== 'accepted' && <Badge tone={acceptance.tone}>{acceptance.label}</Badge>}
                    </>
                )}
                actions={(
                    <>
                        <Button variant="outline" onClick={() => setPrinting(true)}><QrCode className="h-4 w-4" /> {t('assets.print_qr')}</Button>
                        {can('assets.edit') && <Button asChild><Link href={`/app/assets/${asset.id}/edit`}>{t('common.edit')}</Link></Button>}
                    </>
                )}
                band={<StatusBand actions={bandActions}>{state}</StatusBand>}
                signals={signals}
                tabs={tabs}
                activity={activity}
                listLabel={t('assets.sections')}
            />
            <QrPrintModal open={printing} items={[qrItem]} onClose={() => setPrinting(false)} />
        </>
    );
}

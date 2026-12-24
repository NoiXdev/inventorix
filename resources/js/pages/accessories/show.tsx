import { useState } from 'react';
import { Link, router, useForm } from '@inertiajs/react';
import { AlertTriangle, LogIn, LogOut } from 'lucide-react';
import {
    Badge, Button, DescriptionList, Dialog, EmptyState, RecordAvatar,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@noix-dev/brix-react';
import { DetailPage, type DetailTab } from '@/components/page/detail-page';
import { DeleteAction } from '@/components/page/delete-action';
import { FactGrid, FactGroup } from '@/components/page/fact-group';
import { SelectField } from '@/components/form/select-field';
import { ComboboxField } from '@/components/form/combobox-field';
import { NumberField } from '@/components/form/number-field';
import { UserPicker } from '@/components/form/user-picker';
import { TextareaField } from '@/components/form/textarea-field';
import { AssetHistory, type HistoryEntry } from '@/components/assets/asset-history';
import { DisabledReason } from '@/components/disabled-reason';
import { useCan } from '@/hooks/use-can';
import { useConfirm } from '@/hooks/use-confirm';
import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { blockedSignal } from '@/lib/signals';
import { initialsOf } from '@/lib/text';
import { t } from '@/lib/i18n';

type Option = { value: string; label: string };
type TargetType = 'user' | 'location' | 'asset';

interface Accessory {
    id: string; name: string | null; model_number: string | null; qty: number; remaining: number; min_amt: number | null;
    default_purchase_cost: string | null; requestable: boolean; archived: boolean; notes: string | null; image_url: string | null;
    category_name: string | null; manufacturer_name: string | null; location_name: string | null; supplier_name: string | null;
    low_stock: boolean;
}

interface Checkout {
    id: string;
    holder: { type: TargetType | null; name: string | null; url: string | null };
    checked_out_at: string | null;
    note: string | null;
}

interface Props {
    accessory: Accessory;
    checkouts: Checkout[];
    history: HistoryEntry[];
    /** Users, locations and assets for the check-out dialog; loaded when it opens. */
    checkoutOptions?: Record<TargetType, Option[]> | null;
}

const typeLabel = (type: TargetType): string => ({ user: t('common.user'), location: t('common.location'), asset: t('common.asset') })[type];
const TARGET_TYPES: TargetType[] = ['user', 'location', 'asset'];

/** Why this accessory cannot be checked out right now; archived wins over none left. */
function checkoutBlocker(accessory: Accessory): string | null {
    if (accessory.archived) return t('accessories.archived_blocked');
    return accessory.remaining === 0 ? t('stock.none_left') : null;
}

function CheckoutDialog({ accessory, options }: { accessory: Accessory; options?: Props['checkoutOptions'] }) {
    const [open, setOpen] = useState(false);
    const form = useForm({ assignee_type: 'user' as TargetType, assignee_id: '', qty: '1', note: '' });
    const blocker = checkoutBlocker(accessory);
    const openDialog = () => {
        setOpen(true);
        if (!options) router.reload({ only: ['checkoutOptions'] });
    };
    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(`/app/accessories/${accessory.id}/checkout`, { preserveScroll: true, onSuccess: () => { setOpen(false); form.reset(); } });
    };

    return (
        <>
            <DisabledReason reason={blocker}>
                {(describedBy) => (
                    <Button variant="outline" onClick={openDialog} disabled={blocker !== null} aria-describedby={describedBy}>
                        <LogOut className="h-4 w-4" /> {t('assets.checkout')}
                    </Button>
                )}
            </DisabledReason>
            <Dialog open={open} onOpenChange={setOpen} title={t('assets.checkout')} aria-describedby="accessory-checkout-description">
                <div className="space-y-4">
                    <p id="accessory-checkout-description" className="text-sm text-muted-foreground">{options ? t('stock.left', { count: accessory.remaining }) : t('common.loading')}</p>
                    {options && (
                        <form onSubmit={submit} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <SelectField id="accessory_assignee_type" label={t('assets.field.check_out_to')} required
                                    options={TARGET_TYPES.map((type) => ({ value: type, label: typeLabel(type) }))}
                                    value={form.data.assignee_type}
                                    onChange={(v) => form.setData((d) => ({ ...d, assignee_type: v as TargetType, assignee_id: '' }))} />
                                {form.data.assignee_type === 'user' ? (
                                    <UserPicker id="accessory_assignee_id" label={t('common.user')} options={options.user} createUrl="/app/users/quick"
                                        value={form.data.assignee_id} onChange={(v) => form.setData('assignee_id', v)} error={form.errors.assignee_id} />
                                ) : (
                                    <ComboboxField id="accessory_assignee_id" label={typeLabel(form.data.assignee_type)} required
                                        options={options[form.data.assignee_type]}
                                        value={form.data.assignee_id} onChange={(v) => form.setData('assignee_id', v)} error={form.errors.assignee_id} />
                                )}
                            </div>
                            <NumberField id="accessory_qty" label={t('common.quantity')} required step="1" min="1" max={String(accessory.remaining)}
                                value={form.data.qty} onChange={(v) => form.setData('qty', v)} error={form.errors.qty} />
                            <TextareaField id="accessory_note" label={t('common.note')} rows={3} value={form.data.note} onChange={(v) => form.setData('note', v)} error={form.errors.note} />
                            <div className="flex justify-end gap-2 pt-2">
                                <Button type="button" variant="ghost" onClick={() => setOpen(false)}>{t('common.cancel')}</Button>
                                <Button type="submit" loading={form.processing}>{t('assets.checkout')}</Button>
                            </div>
                        </form>
                    )}
                </div>
            </Dialog>
        </>
    );
}

export default function ShowAccessory({ accessory, checkouts, history, checkoutOptions }: Props) {
    const can = useCan();
    const ask = useConfirm();
    const title = accessory.name ?? t('accessories.singular');
    const eyebrow = useRecordEyebrow();

    const checkin = async (c: Checkout) => {
        if (await ask({ title: t('stock.checkin_unit_title', { name: c.holder.name ?? t('stock.this_holder') }), confirmLabel: t('assets.checkin') })) {
            router.post(`/app/accessory-checkouts/${c.id}/checkin`, {}, { preserveScroll: true });
        }
    };

    const overview = (
        <div className="space-y-5">
            <FactGrid>
                <FactGroup title={t('common.general')} items={[
                    { label: t('common.category'), value: accessory.category_name },
                    { label: t('common.manufacturer'), value: accessory.manufacturer_name },
                    { label: t('stock.model_number'), value: accessory.model_number },
                    { label: t('common.location'), value: accessory.location_name },
                ]} />
                <FactGroup title={t('stock.stock')} items={[
                    { label: t('common.quantity'), value: accessory.qty },
                    { label: t('stock.min_qty'), value: accessory.min_amt },
                    { label: t('assets.field.requestable'), value: accessory.requestable ? t('common.yes') : t('common.no') },
                ]} />
                <FactGroup title={t('stock.purchasing')} items={[
                    { label: t('stock.default_supplier'), value: accessory.supplier_name },
                    { label: t('stock.default_purchase_cost'), value: accessory.default_purchase_cost },
                ]} />
            </FactGrid>
            {accessory.notes && (
                <DescriptionList items={[
                    { label: t('common.notes'), value: accessory.notes },
                ]} value={() => <span className="min-w-0 break-words whitespace-pre-line">{accessory.notes}</span>} />
            )}
        </div>
    );

    const checkoutList = checkouts.length === 0 ? (
        <EmptyState size="block" title={t('stock.nothing_checked_out')} />
    ) : (
        <Table>
            <TableHeader>
                <TableRow><TableHead>{t('stock.checked_out_to')}</TableHead><TableHead>{t('stock.since')}</TableHead><TableHead>{t('common.note')}</TableHead><TableHead /></TableRow>
            </TableHeader>
            <TableBody>
                {checkouts.map((c) => {
                    const label = c.holder.type
                        ? t('stock.holder', { type: typeLabel(c.holder.type), name: c.holder.name ?? '—' })
                        : `${t('stock.former_holder')}: ${c.holder.name ?? '—'}`;
                    return (
                        <TableRow key={c.id}>
                            <TableCell>{c.holder.url ? <Link href={c.holder.url} className="hover:underline">{label}</Link> : label}</TableCell>
                            <TableCell>{c.checked_out_at ?? '—'}</TableCell>
                            <TableCell className="max-w-64 truncate">{c.note ?? ''}</TableCell>
                            <TableCell className="text-right">
                                {can('accessories.checkin') && (
                                    <Button size="sm" variant="ghost" aria-label={t('stock.checkin_unit', { name: c.holder.name ?? t('stock.this_holder') })} onClick={() => void checkin(c)}>
                                        <LogIn className="h-4 w-4" /> {t('assets.checkin')}
                                    </Button>
                                )}
                            </TableCell>
                        </TableRow>
                    );
                })}
            </TableBody>
        </Table>
    );

    const tabs: DetailTab[] = [
        { value: 'overview', label: t('detail.overview'), panel: overview },
        { value: 'checkouts', label: t('stock.tab.checked_out'), count: checkouts.length, panel: checkoutList },
    ];
    const activity: DetailTab[] = [
        { value: 'history', label: t('history.tab'), panel: <AssetHistory history={history} /> },
    ];

    return (
        <DetailPage
            title={title}
            breadcrumbs={[{ label: t('accessories.title'), href: '/app/accessories' }, { label: title }]}
            eyebrow={eyebrow}
            leading={<RecordAvatar src={accessory.image_url ?? undefined} initials={initialsOf(title)} />}
            badges={(
                <>
                    <Badge tone={accessory.low_stock ? 'danger' : 'neutral'}>
                        {accessory.low_stock && <AlertTriangle className="h-3 w-3" aria-hidden="true" />}{t('stock.of_available', { remaining: accessory.remaining, qty: accessory.qty })}
                    </Badge>
                    {accessory.archived && <Badge>{t('assets.archived')}</Badge>}
                </>
            )}
            actions={(
                <>
                    {can('accessories.checkout') && <CheckoutDialog accessory={accessory} options={checkoutOptions} />}
                    {can('accessories.edit') && <Button asChild><Link href={`/app/accessories/${accessory.id}/edit`}>{t('common.edit')}</Link></Button>}
                    {can('accessories.delete') && <DeleteAction label={t('common.delete')} confirmTitle={t('stock.delete_title', { name: title })} url={`/app/accessories/${accessory.id}`} blockedReason={checkouts.length > 0 ? t('accessories.errors.units_out') : null} />}
                </>
            )}
            signals={can('accessories.checkout') ? blockedSignal(checkoutBlocker(accessory)) : undefined}
            tabs={tabs}
            activity={activity}
            listLabel={t('accessories.sections')}
        />
    );
}

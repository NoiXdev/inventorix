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
import { ComboboxField } from '@/components/form/combobox-field';
import { NumberField } from '@/components/form/number-field';
import { TextareaField } from '@/components/form/textarea-field';
import { AssetHistory, type HistoryEntry } from '@/components/assets/asset-history';
import { ComponentCheckinDialog } from '@/components/components/component-checkin-dialog';
import { DisabledReason } from '@/components/disabled-reason';
import { useCan } from '@/hooks/use-can';
import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { blockedSignal } from '@/lib/signals';
import { initialsOf } from '@/lib/text';
import { t } from '@/lib/i18n';

type Option = { value: string; label: string };

interface ComponentRecord {
    id: string; name: string; model_number: string | null; serial: string | null; qty: number; min_amt: number | null;
    purchase_cost: string | null; purchase_date: string | null; order_number: string | null;
    notes: string | null; image_url: string | null; category_name: string | null; manufacturer_name: string | null;
    location_name: string | null; supplier_name: string | null; checked_out: number; remaining: number; low_stock: boolean;
}

interface Checkout {
    id: string;
    qty: number;
    asset: { name: string | null; url: string | null };
    checked_out_at: string | null;
    note: string | null;
}

interface Props {
    component: ComponentRecord;
    checkouts: Checkout[];
    history: HistoryEntry[];
    /** Assets for the check-out dialog; loaded when it opens. */
    checkoutOptions?: Option[] | null;
}

/** Why this component cannot be checked out right now. */
function checkoutBlocker(component: ComponentRecord): string | null {
    return component.remaining === 0 ? t('stock.none_left') : null;
}

function CheckoutDialog({ component, options }: { component: ComponentRecord; options?: Option[] | null }) {
    const [open, setOpen] = useState(false);
    const form = useForm({ asset_id: '', qty: '1', note: '' });
    const blocker = checkoutBlocker(component);
    const openDialog = () => {
        setOpen(true);
        if (!options) router.reload({ only: ['checkoutOptions'] });
    };
    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(`/app/components/${component.id}/checkout`, { preserveScroll: true, onSuccess: () => { setOpen(false); form.reset(); } });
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
            <Dialog open={open} onOpenChange={setOpen} title={t('components.checkout_title')} aria-describedby="component-checkout-description">
                <div className="space-y-4">
                    <p id="component-checkout-description" className="text-sm text-muted-foreground">{options ? t('stock.left', { count: component.remaining }) : t('common.loading')}</p>
                    {options && (
                        <form onSubmit={submit} className="space-y-4">
                            <ComboboxField id="component_asset_id" label={t('common.asset')} required options={options}
                                value={form.data.asset_id} onChange={(v) => form.setData('asset_id', v)} error={form.errors.asset_id} />
                            <NumberField id="component_qty" label={t('common.quantity')} required step="1" min="1" max={String(component.remaining)}
                                value={form.data.qty} onChange={(v) => form.setData('qty', v)} error={form.errors.qty} />
                            <TextareaField id="component_note" label={t('common.note')} rows={3} value={form.data.note} onChange={(v) => form.setData('note', v)} error={form.errors.note} />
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

export default function ShowComponent({ component, checkouts, history, checkoutOptions }: Props) {
    const can = useCan();
    const [checkingIn, setCheckingIn] = useState<Checkout | null>(null);
    const title = component.name;
    const eyebrow = useRecordEyebrow();

    const overview = (
        <div className="space-y-5">
            <FactGrid>
                <FactGroup title={t('common.general')} items={[
                    { label: t('common.category'), value: component.category_name },
                    { label: t('common.manufacturer'), value: component.manufacturer_name },
                    { label: t('stock.model_number'), value: component.model_number },
                    { label: t('stock.serial_number'), value: component.serial },
                    { label: t('common.location'), value: component.location_name },
                ]} />
                <FactGroup title={t('stock.stock')} items={[
                    { label: t('stock.available_quantity'), value: `${component.remaining} / ${component.qty}` },
                    { label: t('stock.min_qty'), value: component.min_amt },
                ]} />
                <FactGroup title={t('stock.purchasing')} items={[
                    { label: t('common.supplier'), value: component.supplier_name },
                    { label: t('assets.field.purchase_date'), value: component.purchase_date },
                    { label: t('assets.field.purchase_cost'), value: component.purchase_cost },
                    { label: t('assets.field.order_number'), value: component.order_number },
                ]} />
            </FactGrid>
            {component.notes && (
                <DescriptionList items={[
                    { label: t('common.notes'), value: component.notes },
                ]} value={() => <span className="min-w-0 break-words whitespace-pre-line">{component.notes}</span>} />
            )}
        </div>
    );

    const checkoutList = checkouts.length === 0 ? (
        <EmptyState size="block" title={t('stock.nothing_checked_out')} />
    ) : (
        <Table>
            <TableHeader>
                <TableRow><TableHead>{t('common.asset')}</TableHead><TableHead>{t('common.quantity')}</TableHead><TableHead>{t('stock.since')}</TableHead><TableHead>{t('common.note')}</TableHead><TableHead /></TableRow>
            </TableHeader>
            <TableBody>
                {checkouts.map((c) => (
                    <TableRow key={c.id}>
                        <TableCell>{c.asset.url ? <Link href={c.asset.url} className="hover:underline">{c.asset.name}</Link> : (c.asset.name ?? '—')}</TableCell>
                        <TableCell>{c.qty}</TableCell>
                        <TableCell>{c.checked_out_at ?? '—'}</TableCell>
                        <TableCell className="max-w-64 truncate">{c.note ?? ''}</TableCell>
                        <TableCell className="text-right">
                            {can('components.checkin') && (
                                <Button size="sm" variant="ghost" aria-label={t('components.checkin_from', { name: c.asset.name ?? t('components.this_asset') })} onClick={() => setCheckingIn(c)}>
                                    <LogIn className="h-4 w-4" /> {t('assets.checkin')}
                                </Button>
                            )}
                        </TableCell>
                    </TableRow>
                ))}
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
        <>
            <DetailPage
                title={title}
                breadcrumbs={[{ label: t('components.title'), href: '/app/components' }, { label: title }]}
                eyebrow={eyebrow}
                leading={<RecordAvatar src={component.image_url ?? undefined} initials={initialsOf(title)} />}
                badges={(
                    <Badge tone={component.low_stock ? 'danger' : 'neutral'}>
                        {component.low_stock && <AlertTriangle className="h-3 w-3" aria-hidden="true" />}{t('stock.of_available', { remaining: component.remaining, qty: component.qty })}
                    </Badge>
                )}
                actions={(
                    <>
                        {can('components.checkout') && <CheckoutDialog component={component} options={checkoutOptions} />}
                        {can('components.edit') && <Button asChild><Link href={`/app/components/${component.id}/edit`}>{t('common.edit')}</Link></Button>}
                        {can('components.delete') && <DeleteAction label={t('common.delete')} confirmTitle={t('stock.delete_title', { name: title })} url={`/app/components/${component.id}`} blockedReason={checkouts.length > 0 ? t('components.errors.units_out') : null} />}
                    </>
                )}
                signals={can('components.checkout') ? blockedSignal(checkoutBlocker(component)) : undefined}
                tabs={tabs}
                activity={activity}
                listLabel={t('components.sections')}
            />

            {checkingIn && (
                <ComponentCheckinDialog rowId={checkingIn.id} qty={checkingIn.qty} where={checkingIn.asset.name ?? t('components.this_asset')} onClose={() => setCheckingIn(null)} />
            )}
        </>
    );
}

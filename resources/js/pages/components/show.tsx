import { useState } from 'react';
import { Link, router, useForm } from '@inertiajs/react';
import { AlertTriangle, LogIn, LogOut } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import {
    Badge, Button, Card, CardContent, CardHeader, CardTitle, DescriptionList, DetailLayout, Dialog, EmptyState, Tabs,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow, type DescriptionItem, type TabItem,
} from '@noix-dev/brix-react';
import { ComboboxField } from '@/components/form/combobox-field';
import { NumberField } from '@/components/form/number-field';
import { TextareaField } from '@/components/form/textarea-field';
import { AssetHistory, type HistoryEntry } from '@/components/assets/asset-history';
import { ComponentCheckinDialog } from '@/components/components/component-checkin-dialog';
import { DisabledReason } from '@/components/disabled-reason';
import { useCan } from '@/hooks/use-can';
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

/** A fact whose value is drawn by the page (a multi-line text) rather than as text. */
type Fact = DescriptionItem & { node?: React.ReactNode };

function CheckoutDialog({ component, options }: { component: ComponentRecord; options?: Option[] | null }) {
    const [open, setOpen] = useState(false);
    const form = useForm({ asset_id: '', qty: '1', note: '' });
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
            <DisabledReason reason={component.remaining === 0 ? t('stock.none_left') : null}>
                {(describedBy) => (
                    <Button variant="outline" onClick={openDialog} disabled={component.remaining === 0} aria-describedby={describedBy}>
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

    const summary = (
        <Card>
            <CardContent className="space-y-4">
                {component.image_url && <img src={component.image_url} alt="" className="h-32 w-full rounded-md border object-contain" />}
                <DescriptionList columns={1} items={[
                    { label: t('common.category'), value: component.category_name },
                    { label: t('common.manufacturer'), value: component.manufacturer_name },
                    { label: t('stock.model_number'), value: component.model_number },
                    { label: t('stock.serial_number'), value: component.serial },
                    { label: t('common.location'), value: component.location_name },
                ]} />
            </CardContent>
        </Card>
    );

    const checkoutList = (
        <Card>
            <CardContent>
                {checkouts.length === 0 ? (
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
                )}
            </CardContent>
        </Card>
    );

    const detailsFacts: Fact[] = [
        { label: t('stock.available_quantity'), value: `${component.remaining} / ${component.qty}` },
        { label: t('stock.min_qty'), value: component.min_amt },
        { label: t('common.supplier'), value: component.supplier_name },
        { label: t('assets.field.purchase_date'), value: component.purchase_date },
        { label: t('assets.field.purchase_cost'), value: component.purchase_cost },
        { label: t('assets.field.order_number'), value: component.order_number },
        ...(component.notes ? [{ label: t('common.notes'), value: component.notes, node: <span className="min-w-0 break-words whitespace-pre-line">{component.notes}</span> }] : []),
    ];

    const details = (
        <Card>
            <CardHeader><CardTitle>{t('common.details')}</CardTitle></CardHeader>
            <CardContent>
                <DescriptionList
                    items={detailsFacts}
                    value={(item) => (item as Fact).node}
                />
            </CardContent>
        </Card>
    );

    const tabs: TabItem[] = [
        { value: 'checkouts', label: t('stock.checked_out_tab', { count: checkouts.length }) },
        { value: 'details', label: t('common.details') },
        { value: 'history', label: t('history.tab') },
    ];

    return (
        <AppLayout
            title={component.name}
            breadcrumbs={[{ label: t('components.title'), href: '/app/components' }, { label: component.name }]}
            badges={(
                <Badge tone={component.low_stock ? 'danger' : 'neutral'}>
                    {component.low_stock && <AlertTriangle className="h-3 w-3" aria-hidden="true" />}{t('stock.of_available', { remaining: component.remaining, qty: component.qty })}
                </Badge>
            )}
            actions={(
                <>
                    {can('components.checkout') && <CheckoutDialog component={component} options={checkoutOptions} />}
                    {can('components.edit') && <Button asChild><Link href={`/app/components/${component.id}/edit`}>{t('common.edit')}</Link></Button>}
                </>
            )}
        >
            <DetailLayout nav={summary}>
                <Tabs
                    className="gap-4"
                    listLabel={t('components.sections')}
                    items={tabs}
                    defaultValue="checkouts"
                    panels={{ checkouts: checkoutList, details, history: <AssetHistory history={history} /> }}
                />
            </DetailLayout>

            {checkingIn && (
                <ComponentCheckinDialog rowId={checkingIn.id} qty={checkingIn.qty} where={checkingIn.asset.name ?? t('components.this_asset')} onClose={() => setCheckingIn(null)} />
            )}
        </AppLayout>
    );
}

import { useState } from 'react';
import { Link, router, useForm } from '@inertiajs/react';
import { AlertTriangle, LogOut } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import {
    Badge, Button, Card, CardContent, CardHeader, CardTitle, DescriptionList, DetailLayout, Dialog, EmptyState, Tabs,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow, type DescriptionItem, type TabItem,
} from '@noix-dev/brix-react';
import { NumberField } from '@/components/form/number-field';
import { UserPicker } from '@/components/form/user-picker';
import { TextareaField } from '@/components/form/textarea-field';
import { AssetHistory, type HistoryEntry } from '@/components/assets/asset-history';
import { DisabledReason } from '@/components/disabled-reason';
import { useCan } from '@/hooks/use-can';
import { t } from '@/lib/i18n';

type Option = { value: string; label: string };

interface Consumable {
    id: string; name: string; model_number: string | null; item_no: string | null; qty: number; min_amt: number | null;
    purchase_cost: string | null; purchase_date: string | null; order_number: string | null; requestable: boolean; archived: boolean;
    notes: string | null; image_url: string | null; category_name: string | null; manufacturer_name: string | null;
    location_name: string | null; supplier_name: string | null; handed_out: number; remaining: number; low_stock: boolean;
}

interface Assignment {
    id: string;
    user_name: string | null;
    user_url: string | null;
    qty: number;
    checked_out_at: string | null;
    note: string | null;
}

interface Props {
    consumable: Consumable;
    assignments: Assignment[];
    history: HistoryEntry[];
    /** Users for the check-out dialog; loaded when it opens. */
    checkoutOptions?: { user: Option[] } | null;
}

/** A fact whose value is drawn by the page (a multi-line text) rather than as text. */
type Fact = DescriptionItem & { node?: React.ReactNode };

function CheckoutDialog({ consumable, options }: { consumable: Consumable; options?: Props['checkoutOptions'] }) {
    const [open, setOpen] = useState(false);
    const form = useForm({ user_id: '', qty: '1', note: '' });
    const blocker = consumable.archived ? t('consumables.archived_blocked') : consumable.remaining === 0 ? t('stock.none_left') : null;
    const openDialog = () => {
        setOpen(true);
        if (!options) router.reload({ only: ['checkoutOptions'] });
    };
    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(`/app/consumables/${consumable.id}/checkout`, { preserveScroll: true, onSuccess: () => { setOpen(false); form.reset(); } });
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
            <Dialog open={open} onOpenChange={setOpen} title={t('assets.checkout')} aria-describedby="consumable-checkout-description">
                <div className="space-y-4">
                    <p id="consumable-checkout-description" className="text-sm text-muted-foreground">
                        {options ? t('consumables.checkout_desc', { remaining: consumable.remaining }) : t('common.loading')}
                    </p>
                    {options && (
                        <form onSubmit={submit} className="space-y-4">
                            <UserPicker id="consumable_user_id" label={t('common.user')} options={options.user} createUrl="/app/users/quick"
                                value={form.data.user_id} onChange={(v) => form.setData('user_id', v)} error={form.errors.user_id} />
                            <NumberField id="consumable_qty" label={t('common.quantity')} required step="1" min="1" max={String(consumable.remaining)}
                                value={form.data.qty} onChange={(v) => form.setData('qty', v)} error={form.errors.qty} />
                            <TextareaField id="consumable_note" label={t('common.note')} rows={3} value={form.data.note} onChange={(v) => form.setData('note', v)} error={form.errors.note} />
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

export default function ShowConsumable({ consumable, assignments, history, checkoutOptions }: Props) {
    const can = useCan();

    const summary = (
        <Card>
            <CardContent className="space-y-4">
                {consumable.image_url && <img src={consumable.image_url} alt="" className="h-32 w-full rounded-md border object-contain" />}
                <DescriptionList columns={1} items={[
                    { label: t('common.category'), value: consumable.category_name },
                    { label: t('common.manufacturer'), value: consumable.manufacturer_name },
                    { label: t('stock.model_number'), value: consumable.model_number },
                    { label: t('stock.item_number'), value: consumable.item_no },
                    { label: t('common.location'), value: consumable.location_name },
                ]} />
            </CardContent>
        </Card>
    );

    const assignmentList = (
        <Card>
            <CardContent>
                {assignments.length === 0 ? (
                    <EmptyState size="block" title={t('consumables.nothing_handed')} />
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow><TableHead>{t('common.user')}</TableHead><TableHead>{t('common.quantity')}</TableHead><TableHead>{t('stock.date')}</TableHead><TableHead>{t('common.note')}</TableHead></TableRow>
                        </TableHeader>
                        <TableBody>
                            {assignments.map((a) => (
                                <TableRow key={a.id}>
                                    <TableCell>{a.user_url ? <Link href={a.user_url} className="hover:underline">{a.user_name ?? '—'}</Link> : `${a.user_name ?? '—'} ${t('stock.deleted_suffix')}`}</TableCell>
                                    <TableCell>{a.qty}</TableCell>
                                    <TableCell>{a.checked_out_at ?? '—'}</TableCell>
                                    <TableCell className="max-w-64 truncate">{a.note ?? ''}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </CardContent>
        </Card>
    );

    const detailsFacts: Fact[] = [
        { label: t('common.quantity'), value: consumable.qty },
        { label: t('stock.min_qty'), value: consumable.min_amt },
        { label: t('common.supplier'), value: consumable.supplier_name },
        { label: t('assets.field.purchase_date'), value: consumable.purchase_date },
        { label: t('assets.field.purchase_cost'), value: consumable.purchase_cost },
        { label: t('assets.field.order_number'), value: consumable.order_number },
        { label: t('assets.field.requestable'), value: consumable.requestable ? t('common.yes') : t('common.no') },
        ...(consumable.notes ? [{ label: t('common.notes'), value: consumable.notes, node: <span className="min-w-0 break-words whitespace-pre-line">{consumable.notes}</span> }] : []),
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
        { value: 'assignments', label: t('consumables.tab_handed', { count: consumable.handed_out }) },
        { value: 'details', label: t('common.details') },
        { value: 'history', label: t('history.tab') },
    ];

    return (
        <AppLayout
            title={consumable.name}
            breadcrumbs={[{ label: t('consumables.title'), href: '/app/consumables' }, { label: consumable.name }]}
            badges={(
                <>
                    <Badge tone={consumable.low_stock ? 'danger' : 'neutral'}>
                        {consumable.low_stock && <AlertTriangle className="h-3 w-3" aria-hidden="true" />}{t('stock.of_left', { remaining: consumable.remaining, qty: consumable.qty })}
                    </Badge>
                    {consumable.archived && <Badge>{t('assets.archived')}</Badge>}
                </>
            )}
            actions={(
                <>
                    {can('consumables.checkout') && <CheckoutDialog consumable={consumable} options={checkoutOptions} />}
                    {can('consumables.edit') && <Button asChild><Link href={`/app/consumables/${consumable.id}/edit`}>{t('common.edit')}</Link></Button>}
                </>
            )}
        >
            <DetailLayout nav={summary}>
                <Tabs
                    className="gap-4"
                    listLabel={t('consumables.sections')}
                    items={tabs}
                    defaultValue="assignments"
                    panels={{ assignments: assignmentList, details, history: <AssetHistory history={history} /> }}
                />
            </DetailLayout>
        </AppLayout>
    );
}

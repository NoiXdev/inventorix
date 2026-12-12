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
    const blocker = consumable.archived ? 'Archived consumables cannot be checked out' : consumable.remaining === 0 ? 'None left' : null;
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
                        <LogOut className="h-4 w-4" /> Check out
                    </Button>
                )}
            </DisabledReason>
            <Dialog open={open} onOpenChange={setOpen} title="Check out" aria-describedby="consumable-checkout-description">
                <div className="space-y-4">
                    <p id="consumable-checkout-description" className="text-sm text-muted-foreground">
                        {options ? `Handed to a user and not taken back. ${consumable.remaining} left.` : 'Loading…'}
                    </p>
                    {options && (
                        <form onSubmit={submit} className="space-y-4">
                            <UserPicker id="consumable_user_id" label="User" options={options.user} createUrl="/app/users/quick"
                                value={form.data.user_id} onChange={(v) => form.setData('user_id', v)} error={form.errors.user_id} />
                            <NumberField id="consumable_qty" label="Quantity" required step="1" min="1" max={String(consumable.remaining)}
                                value={form.data.qty} onChange={(v) => form.setData('qty', v)} error={form.errors.qty} />
                            <TextareaField id="consumable_note" label="Note" rows={3} value={form.data.note} onChange={(v) => form.setData('note', v)} error={form.errors.note} />
                            <div className="flex justify-end gap-2 pt-2">
                                <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
                                <Button type="submit" loading={form.processing}>Check out</Button>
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
                    { label: 'Category', value: consumable.category_name },
                    { label: 'Manufacturer', value: consumable.manufacturer_name },
                    { label: 'Model number', value: consumable.model_number },
                    { label: 'Item number', value: consumable.item_no },
                    { label: 'Location', value: consumable.location_name },
                ]} />
            </CardContent>
        </Card>
    );

    const assignmentList = (
        <Card>
            <CardContent>
                {assignments.length === 0 ? (
                    <EmptyState size="block" title="Nothing was handed out yet." />
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow><TableHead>User</TableHead><TableHead>Quantity</TableHead><TableHead>Date</TableHead><TableHead>Note</TableHead></TableRow>
                        </TableHeader>
                        <TableBody>
                            {assignments.map((a) => (
                                <TableRow key={a.id}>
                                    <TableCell>{a.user_url ? <Link href={a.user_url} className="hover:underline">{a.user_name ?? '—'}</Link> : `${a.user_name ?? '—'} (deleted)`}</TableCell>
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
        { label: 'Quantity', value: consumable.qty },
        { label: 'Minimum quantity', value: consumable.min_amt },
        { label: 'Supplier', value: consumable.supplier_name },
        { label: 'Purchase date', value: consumable.purchase_date },
        { label: 'Purchase cost', value: consumable.purchase_cost },
        { label: 'Order number', value: consumable.order_number },
        { label: 'Requestable', value: consumable.requestable ? 'Yes' : 'No' },
        ...(consumable.notes ? [{ label: 'Notes', value: consumable.notes, node: <span className="min-w-0 break-words whitespace-pre-line">{consumable.notes}</span> }] : []),
    ];

    const details = (
        <Card>
            <CardHeader><CardTitle>Details</CardTitle></CardHeader>
            <CardContent>
                <DescriptionList
                    items={detailsFacts}
                    value={(item) => (item as Fact).node}
                />
            </CardContent>
        </Card>
    );

    const tabs: TabItem[] = [
        { value: 'assignments', label: `Handed out (${consumable.handed_out})` },
        { value: 'details', label: 'Details' },
        { value: 'history', label: 'History' },
    ];

    return (
        <AppLayout
            title={consumable.name}
            breadcrumbs={[{ label: 'Consumables', href: '/app/consumables' }, { label: consumable.name }]}
            badges={(
                <>
                    <Badge tone={consumable.low_stock ? 'danger' : 'neutral'}>
                        {consumable.low_stock && <AlertTriangle className="h-3 w-3" aria-hidden="true" />}{consumable.remaining} of {consumable.qty} left
                    </Badge>
                    {consumable.archived && <Badge>Archived</Badge>}
                </>
            )}
            actions={(
                <>
                    {can('consumables.checkout') && <CheckoutDialog consumable={consumable} options={checkoutOptions} />}
                    {can('consumables.edit') && <Button asChild><Link href={`/app/consumables/${consumable.id}/edit`}>Edit</Link></Button>}
                </>
            )}
        >
            <DetailLayout nav={summary}>
                <Tabs
                    className="gap-4"
                    listLabel="Consumable sections"
                    items={tabs}
                    defaultValue="assignments"
                    panels={{ assignments: assignmentList, details, history: <AssetHistory history={history} /> }}
                />
            </DetailLayout>
        </AppLayout>
    );
}

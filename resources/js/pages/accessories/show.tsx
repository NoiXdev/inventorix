import { useState } from 'react';
import { Link, router, useForm } from '@inertiajs/react';
import { AlertTriangle, LogIn, LogOut } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import {
    Badge, Button, Card, CardContent, CardHeader, CardTitle, DescriptionList, DetailLayout, Dialog, EmptyState, Tabs,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow, type DescriptionItem, type TabItem,
} from '@noix-dev/brix-react';
import { SelectField } from '@/components/form/select-field';
import { ComboboxField } from '@/components/form/combobox-field';
import { NumberField } from '@/components/form/number-field';
import { UserPicker } from '@/components/form/user-picker';
import { TextareaField } from '@/components/form/textarea-field';
import { AssetHistory, type HistoryEntry } from '@/components/assets/asset-history';
import { DisabledReason } from '@/components/disabled-reason';
import { useCan } from '@/hooks/use-can';
import { useConfirm } from '@/hooks/use-confirm';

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

const TYPE_LABEL: Record<TargetType, string> = { user: 'User', location: 'Location', asset: 'Asset' };

/** A fact whose value is drawn by the page (a multi-line text) rather than as text. */
type Fact = DescriptionItem & { node?: React.ReactNode };

function CheckoutDialog({ accessory, options }: { accessory: Accessory; options?: Props['checkoutOptions'] }) {
    const [open, setOpen] = useState(false);
    const form = useForm({ assignee_type: 'user' as TargetType, assignee_id: '', qty: '1', note: '' });
    const blocker = accessory.archived ? 'Archived accessories cannot be checked out' : accessory.remaining === 0 ? 'None left' : null;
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
                        <LogOut className="h-4 w-4" /> Check out
                    </Button>
                )}
            </DisabledReason>
            <Dialog open={open} onOpenChange={setOpen} title="Check out" aria-describedby="accessory-checkout-description">
                <div className="space-y-4">
                    <p id="accessory-checkout-description" className="text-sm text-muted-foreground">{options ? `${accessory.remaining} left.` : 'Loading…'}</p>
                    {options && (
                        <form onSubmit={submit} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <SelectField id="accessory_assignee_type" label="Check out to" required
                                    options={(Object.keys(TYPE_LABEL) as TargetType[]).map((t) => ({ value: t, label: TYPE_LABEL[t] }))}
                                    value={form.data.assignee_type}
                                    onChange={(v) => form.setData((d) => ({ ...d, assignee_type: v as TargetType, assignee_id: '' }))} />
                                {form.data.assignee_type === 'user' ? (
                                    <UserPicker id="accessory_assignee_id" label="User" options={options.user} createUrl="/app/users/quick"
                                        value={form.data.assignee_id} onChange={(v) => form.setData('assignee_id', v)} error={form.errors.assignee_id} />
                                ) : (
                                    <ComboboxField id="accessory_assignee_id" label={TYPE_LABEL[form.data.assignee_type]} required
                                        options={options[form.data.assignee_type]}
                                        value={form.data.assignee_id} onChange={(v) => form.setData('assignee_id', v)} error={form.errors.assignee_id} />
                                )}
                            </div>
                            <NumberField id="accessory_qty" label="Quantity" required step="1" min="1" max={String(accessory.remaining)}
                                value={form.data.qty} onChange={(v) => form.setData('qty', v)} error={form.errors.qty} />
                            <TextareaField id="accessory_note" label="Note" rows={3} value={form.data.note} onChange={(v) => form.setData('note', v)} error={form.errors.note} />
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

export default function ShowAccessory({ accessory, checkouts, history, checkoutOptions }: Props) {
    const can = useCan();
    const ask = useConfirm();
    const title = accessory.name ?? 'Accessory';

    const checkin = async (c: Checkout) => {
        if (await ask({ title: `Check in the unit of ${c.holder.name ?? 'this holder'}?`, confirmLabel: 'Check in' })) {
            router.post(`/app/accessory-checkouts/${c.id}/checkin`, {}, { preserveScroll: true });
        }
    };

    const summary = (
        <Card>
            <CardContent className="space-y-4">
                {accessory.image_url && <img src={accessory.image_url} alt="" className="h-32 w-full rounded-md border object-contain" />}
                <DescriptionList columns={1} items={[
                    { label: 'Category', value: accessory.category_name },
                    { label: 'Manufacturer', value: accessory.manufacturer_name },
                    { label: 'Model number', value: accessory.model_number },
                    { label: 'Location', value: accessory.location_name },
                ]} />
            </CardContent>
        </Card>
    );

    const checkoutList = (
        <Card>
            <CardContent>
                {checkouts.length === 0 ? (
                    <EmptyState size="block" title="Nothing is checked out." />
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow><TableHead>Checked out to</TableHead><TableHead>Since</TableHead><TableHead>Note</TableHead><TableHead /></TableRow>
                        </TableHeader>
                        <TableBody>
                            {checkouts.map((c) => {
                                const label = `${c.holder.type ? TYPE_LABEL[c.holder.type] : 'Former holder'}: ${c.holder.name ?? '—'}`;
                                return (
                                    <TableRow key={c.id}>
                                        <TableCell>{c.holder.url ? <Link href={c.holder.url} className="hover:underline">{label}</Link> : label}</TableCell>
                                        <TableCell>{c.checked_out_at ?? '—'}</TableCell>
                                        <TableCell className="max-w-64 truncate">{c.note ?? ''}</TableCell>
                                        <TableCell className="text-right">
                                            {can('accessories.checkin') && (
                                                <Button size="sm" variant="ghost" aria-label={`Check in the unit of ${c.holder.name ?? 'this holder'}`} onClick={() => void checkin(c)}>
                                                    <LogIn className="h-4 w-4" /> Check in
                                                </Button>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                )}
            </CardContent>
        </Card>
    );

    const detailsFacts: Fact[] = [
        { label: 'Quantity', value: accessory.qty },
        { label: 'Minimum quantity', value: accessory.min_amt },
        { label: 'Default supplier', value: accessory.supplier_name },
        { label: 'Default purchase cost', value: accessory.default_purchase_cost },
        { label: 'Requestable', value: accessory.requestable ? 'Yes' : 'No' },
        ...(accessory.notes ? [{ label: 'Notes', value: accessory.notes, node: <span className="min-w-0 break-words whitespace-pre-line">{accessory.notes}</span> }] : []),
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
        { value: 'checkouts', label: `Checked out (${checkouts.length})` },
        { value: 'details', label: 'Details' },
        { value: 'history', label: 'History' },
    ];

    return (
        <AppLayout
            title={title}
            breadcrumbs={[{ label: 'Accessories', href: '/app/accessories' }, { label: title }]}
            badges={(
                <>
                    <Badge tone={accessory.low_stock ? 'danger' : 'neutral'}>
                        {accessory.low_stock && <AlertTriangle className="h-3 w-3" aria-hidden="true" />}{accessory.remaining} of {accessory.qty} available
                    </Badge>
                    {accessory.archived && <Badge>Archived</Badge>}
                </>
            )}
            actions={(
                <>
                    {can('accessories.checkout') && <CheckoutDialog accessory={accessory} options={checkoutOptions} />}
                    {can('accessories.edit') && <Button asChild><Link href={`/app/accessories/${accessory.id}/edit`}>Edit</Link></Button>}
                </>
            )}
        >
            <DetailLayout nav={summary}>
                <Tabs
                    className="gap-4"
                    listLabel="Accessory sections"
                    items={tabs}
                    defaultValue="checkouts"
                    panels={{ checkouts: checkoutList, details, history: <AssetHistory history={history} /> }}
                />
            </DetailLayout>
        </AppLayout>
    );
}

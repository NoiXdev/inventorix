import { useState } from 'react';
import { Link, router, useForm } from '@inertiajs/react';
import { AlertTriangle, LogIn, LogOut } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import {
    Badge, Button, Card, CardContent, CardHeader, CardTitle, DescriptionList, DetailLayout, Dialog, Tabs,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow, type DescriptionItem, type TabItem,
} from '@noix-dev/brix-react';
import { SelectField } from '@/components/form/select-field';
import { ComboboxField } from '@/components/form/combobox-field';
import { UserPicker } from '@/components/form/user-picker';
import { TextareaField } from '@/components/form/textarea-field';
import { AssetHistory, type HistoryEntry } from '@/components/assets/asset-history';
import { DisabledReason } from '@/components/disabled-reason';
import { useCan } from '@/hooks/use-can';
import { useConfirm } from '@/hooks/use-confirm';
import type { LicenseInitial } from './license-form';

type Option = { value: string; label: string };

interface License extends LicenseInitial {
    has_product_key: boolean;
    category_name: string | null; manufacturer_name: string | null; supplier_name: string | null; depreciation_name: string | null;
    free_seats: number; low: boolean;
}

interface Seat {
    id: string;
    retired: boolean;
    holder: { type: 'user' | 'asset'; name: string | null; url: string } | null;
    checked_out_at: string | null;
    notes: string | null;
}

interface Props {
    license: License;
    seats: Seat[];
    history: HistoryEntry[];
    /** Users and assets for the check-out dialog; loaded when it opens. */
    checkoutOptions?: { user: Option[]; asset: Option[] } | null;
}

/** A fact whose value is drawn by the page (a multi-line text, a control) rather than as text. */
type Fact = DescriptionItem & { node?: React.ReactNode };

const yesNo = (v: boolean) => (v ? 'Yes' : 'No');

function CheckoutDialog({ licenseId, options, disabled }: { licenseId: string; options?: Props['checkoutOptions']; disabled: boolean }) {
    const [open, setOpen] = useState(false);
    const form = useForm({ assignee_type: 'user', assignee_id: '', note: '' });
    const openDialog = () => {
        setOpen(true);
        if (!options) router.reload({ only: ['checkoutOptions'] });
    };
    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(`/app/licenses/${licenseId}/checkout`, { preserveScroll: true, onSuccess: () => { setOpen(false); form.reset(); } });
    };

    return (
        <>
            <DisabledReason reason={disabled ? 'No free seats' : null}>
                {(describedBy) => (
                    <Button variant="outline" onClick={openDialog} disabled={disabled} aria-describedby={describedBy}>
                        <LogOut className="h-4 w-4" /> Check out seat
                    </Button>
                )}
            </DisabledReason>
            <Dialog open={open} onOpenChange={setOpen} title="Check out a seat" aria-describedby="license-checkout-description">
                <div className="space-y-4">
                    <p id="license-checkout-description" className="text-sm text-muted-foreground">
                        {options ? 'A free seat goes to a user or an asset.' : 'Loading…'}
                    </p>
                    {options && (
                        <form onSubmit={submit} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <SelectField id="license_assignee_type" label="Check out to" required
                                    options={[{ value: 'user', label: 'User' }, { value: 'asset', label: 'Asset' }]}
                                    value={form.data.assignee_type} onChange={(v) => form.setData((d) => ({ ...d, assignee_type: v, assignee_id: '' }))} />
                                {form.data.assignee_type === 'user' ? (
                                    <UserPicker id="license_assignee_id" label="User" options={options.user} createUrl="/app/users/quick"
                                        value={form.data.assignee_id} onChange={(v) => form.setData('assignee_id', v)} error={form.errors.assignee_id} />
                                ) : (
                                    <ComboboxField id="license_assignee_id" label="Asset" required options={options.asset}
                                        value={form.data.assignee_id} onChange={(v) => form.setData('assignee_id', v)} error={form.errors.assignee_id} />
                                )}
                            </div>
                            <TextareaField id="license_note" label="Note" rows={3} value={form.data.note} onChange={(v) => form.setData('note', v)} error={form.errors.note} />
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

export default function ShowLicense({ license, seats, history, checkoutOptions }: Props) {
    const can = useCan();
    const ask = useConfirm();
    const [showKey, setShowKey] = useState(false);

    const checkin = async (seat: Seat) => {
        const holder = seat.holder?.name ?? 'this holder';
        const confirmed = await ask({
            title: `Check in the seat of ${holder}?`,
            description: license.reassignable ? undefined : 'The license is not reassignable: the seat will be used up.',
            confirmLabel: 'Check in',
            destructive: !license.reassignable,
        });
        if (confirmed) router.post(`/app/license-seats/${seat.id}/checkin`, {}, { preserveScroll: true });
    };

    const productKey = license.product_key !== null ? (
        <span className="flex min-w-0 items-start gap-2">
            <code className="min-w-0 rounded bg-muted px-2 py-1 break-all">{showKey ? license.product_key : '••••••••••••'}</code>
            <Button size="sm" variant="ghost" onClick={() => setShowKey((v) => !v)}>{showKey ? 'Hide' : 'Show'}</Button>
        </span>
    ) : undefined;

    const summaryFacts: Fact[] = [
        {
            label: 'Product key',
            value: license.product_key !== null ? '••••' : license.has_product_key ? 'Hidden (needs the permission to view product keys)' : null,
            node: productKey,
        },
        { label: 'Category', value: license.category_name },
        { label: 'Manufacturer', value: license.manufacturer_name },
        { label: 'Licensed to', value: [license.licensed_to_name, license.licensed_to_email].filter(Boolean).join(' · ') || null },
        { label: 'Expiration date', value: license.expiration_date },
    ];

    const summary = (
        <Card>
            <CardContent>
                <DescriptionList
                    columns={1}
                    items={summaryFacts}
                    value={(item) => (item as Fact).node}
                />
            </CardContent>
        </Card>
    );

    const seatList = (
        <Card>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow><TableHead>Seat</TableHead><TableHead>Checked out to</TableHead><TableHead>Since</TableHead><TableHead>Note</TableHead><TableHead /></TableRow>
                    </TableHeader>
                    <TableBody>
                        {seats.map((s, i) => (
                            <TableRow key={s.id}>
                                <TableCell>{i + 1}</TableCell>
                                <TableCell>
                                    {s.holder
                                        ? <Link href={s.holder.url} className="hover:underline">{s.holder.type === 'user' ? 'User' : 'Asset'}: {s.holder.name ?? '—'}</Link>
                                        : s.retired ? <Badge>Used up</Badge> : <span className="text-muted-foreground">Free</span>}
                                </TableCell>
                                <TableCell>{s.checked_out_at ?? '—'}</TableCell>
                                <TableCell className="max-w-64 truncate">{s.notes ?? ''}</TableCell>
                                <TableCell className="text-right">
                                    {s.holder && can('licenses.checkin') && (
                                        <Button size="sm" variant="ghost" aria-label={`Check in the seat of ${s.holder.name ?? 'this holder'}`} onClick={() => void checkin(s)}>
                                            <LogIn className="h-4 w-4" /> Check in
                                        </Button>
                                    )}
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );

    const detailsFacts: Fact[] = [
        { label: 'Reassignable', value: yesNo(license.reassignable) },
        { label: 'Maintained', value: yesNo(license.maintained) },
        { label: 'Minimum free seats', value: license.min_amt },
        { label: 'Supplier', value: license.supplier_name },
        { label: 'Purchase date', value: license.purchase_date },
        { label: 'Purchase cost', value: license.purchase_cost },
        { label: 'Order number', value: license.order_number },
        { label: 'Purchase order', value: license.purchase_order },
        { label: 'Depreciation', value: license.depreciation_name },
        { label: 'Termination date', value: license.termination_date },
        { label: 'Requestable', value: yesNo(license.requestable) },
        ...(license.notes ? [{ label: 'Notes', value: license.notes, node: <span className="min-w-0 break-words whitespace-pre-line">{license.notes}</span> }] : []),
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
        { value: 'seats', label: `Seats (${seats.length})` },
        { value: 'details', label: 'Details' },
        { value: 'history', label: 'History' },
    ];

    return (
        <AppLayout
            title={license.name}
            breadcrumbs={[{ label: 'Licenses', href: '/app/licenses' }, { label: license.name }]}
            badges={(
                <Badge tone={license.low ? 'danger' : 'neutral'}>
                    {license.low && <AlertTriangle className="h-3 w-3" aria-hidden="true" />}{license.free_seats} of {license.seats} free
                </Badge>
            )}
            actions={(
                <>
                    {can('licenses.checkout') && <CheckoutDialog licenseId={license.id} options={checkoutOptions} disabled={license.free_seats === 0} />}
                    {can('licenses.edit') && <Button asChild><Link href={`/app/licenses/${license.id}/edit`}>Edit</Link></Button>}
                </>
            )}
        >
            <DetailLayout nav={summary}>
                <Tabs
                    className="gap-4"
                    listLabel="License sections"
                    items={tabs}
                    defaultValue="seats"
                    panels={{ seats: seatList, details, history: <AssetHistory history={history} /> }}
                />
            </DetailLayout>
        </AppLayout>
    );
}

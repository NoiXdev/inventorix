import { useState } from 'react';
import { Link, router, useForm } from '@inertiajs/react';
import { AlertTriangle, LogIn, LogOut } from 'lucide-react';
import {
    Badge, Button, Dialog, RecordAvatar,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow, DescriptionList,
} from '@noix-dev/brix-react';
import { DetailPage, StatusBand, type DetailTab } from '@/components/page/detail-page';
import { DeleteAction } from '@/components/page/delete-action';
import { FactGrid, FactGroup, type Fact } from '@/components/page/fact-group';
import { SelectField } from '@/components/form/select-field';
import { ComboboxField } from '@/components/form/combobox-field';
import { UserPicker } from '@/components/form/user-picker';
import { TextareaField } from '@/components/form/textarea-field';
import { AssetHistory, type HistoryEntry } from '@/components/assets/asset-history';
import { DisabledReason } from '@/components/disabled-reason';
import { useCan } from '@/hooks/use-can';
import { useConfirm } from '@/hooks/use-confirm';
import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { localToday } from '@/lib/signals';
import { initialsOf } from '@/lib/text';
import type { LicenseInitial } from './license-form';
import { t } from '@/lib/i18n';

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

const yesNo = (v: boolean) => (v ? t('common.yes') : t('common.no'));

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
            <DisabledReason reason={disabled ? t('licenses.no_free_seats') : null}>
                {(describedBy) => (
                    <Button variant="outline" onClick={openDialog} disabled={disabled} aria-describedby={describedBy}>
                        <LogOut className="h-4 w-4" /> {t('licenses.checkout_seat')}
                    </Button>
                )}
            </DisabledReason>
            <Dialog open={open} onOpenChange={setOpen} title={t('licenses.checkout_title')} aria-describedby="license-checkout-description">
                <div className="space-y-4">
                    <p id="license-checkout-description" className="text-sm text-muted-foreground">
                        {options ? t('licenses.checkout_desc') : t('common.loading')}
                    </p>
                    {options && (
                        <form onSubmit={submit} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <SelectField id="license_assignee_type" label={t('assets.field.check_out_to')} required
                                    options={[{ value: 'user', label: t('common.user') }, { value: 'asset', label: t('common.asset') }]}
                                    value={form.data.assignee_type} onChange={(v) => form.setData((d) => ({ ...d, assignee_type: v, assignee_id: '' }))} />
                                {form.data.assignee_type === 'user' ? (
                                    <UserPicker id="license_assignee_id" label={t('common.user')} options={options.user} createUrl="/app/users/quick"
                                        value={form.data.assignee_id} onChange={(v) => form.setData('assignee_id', v)} error={form.errors.assignee_id} />
                                ) : (
                                    <ComboboxField id="license_assignee_id" label={t('common.asset')} required options={options.asset}
                                        value={form.data.assignee_id} onChange={(v) => form.setData('assignee_id', v)} error={form.errors.assignee_id} />
                                )}
                            </div>
                            <TextareaField id="license_note" label={t('common.note')} rows={3} value={form.data.note} onChange={(v) => form.setData('note', v)} error={form.errors.note} />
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

export default function ShowLicense({ license, seats, history, checkoutOptions }: Props) {
    const can = useCan();
    const ask = useConfirm();
    const [showKey, setShowKey] = useState(false);
    const eyebrow = useRecordEyebrow();

    const checkin = async (seat: Seat) => {
        const holder = seat.holder?.name ?? t('stock.this_holder');
        const confirmed = await ask({
            title: t('licenses.checkin_title', { name: holder }),
            description: license.reassignable ? undefined : t('licenses.not_reassignable'),
            confirmLabel: t('assets.checkin'),
            destructive: !license.reassignable,
        });
        if (confirmed) router.post(`/app/license-seats/${seat.id}/checkin`, {}, { preserveScroll: true });
    };

    const productKey = license.product_key !== null ? (
        <span className="flex min-w-0 items-start gap-2">
            <code className="min-w-0 rounded bg-muted px-2 py-1 break-all">{showKey ? license.product_key : '••••••••••••'}</code>
            <Button size="sm" variant="ghost" onClick={() => setShowKey((v) => !v)}>{showKey ? t('common.hide') : t('common.show')}</Button>
        </span>
    ) : undefined;

    const overview = (
        <div className="space-y-5">
            <FactGrid>
                <FactGroup title={t('common.general')} items={[
                    {
                        label: t('licenses.product_key'),
                        value: license.product_key !== null ? '••••' : license.has_product_key ? t('licenses.key_hidden') : null,
                        node: productKey,
                    },
                    { label: t('common.category'), value: license.category_name },
                    { label: t('common.manufacturer'), value: license.manufacturer_name },
                    { label: t('licenses.licensed_to'), value: [license.licensed_to_name, license.licensed_to_email].filter(Boolean).join(' · ') || null },
                    { label: t('licenses.expiration_date'), value: license.expiration_date },
                    { label: t('licenses.termination_date'), value: license.termination_date },
                ]} />
                <FactGroup title={t('licenses.purchasing_term')} items={[
                    { label: t('common.supplier'), value: license.supplier_name },
                    { label: t('assets.field.purchase_date'), value: license.purchase_date },
                    { label: t('assets.field.purchase_cost'), value: license.purchase_cost },
                    { label: t('assets.field.order_number'), value: license.order_number },
                    { label: t('licenses.purchase_order'), value: license.purchase_order },
                    { label: t('licenses.depreciation'), value: license.depreciation_name },
                ]} />
                <FactGroup title={t('licenses.seats')} items={[
                    { label: t('licenses.reassignable'), value: yesNo(license.reassignable) },
                    { label: t('licenses.maintained'), value: yesNo(license.maintained) },
                    { label: t('licenses.min_free_seats'), value: license.min_amt },
                    { label: t('assets.field.requestable'), value: yesNo(license.requestable) },
                ]} />
            </FactGrid>
            {license.notes && (
                <DescriptionList items={[
                    { label: t('common.notes'), value: license.notes },
                ]} value={() => <span className="min-w-0 break-words whitespace-pre-line">{license.notes}</span>} />
            )}
        </div>
    );

    const seatList = (
        <Table>
                    <TableHeader>
                        <TableRow><TableHead>{t('licenses.seat')}</TableHead><TableHead>{t('stock.checked_out_to')}</TableHead><TableHead>{t('stock.since')}</TableHead><TableHead>{t('common.note')}</TableHead><TableHead /></TableRow>
                    </TableHeader>
                    <TableBody>
                        {seats.map((s, i) => (
                            <TableRow key={s.id}>
                                <TableCell>{i + 1}</TableCell>
                                <TableCell>
                                    {s.holder
                                        ? <Link href={s.holder.url} className="hover:underline">{t('stock.holder', { type: s.holder.type === 'user' ? t('common.user') : t('common.asset'), name: s.holder.name ?? '—' })}</Link>
                                        : s.retired ? <Badge>{t('licenses.used_up')}</Badge> : <span className="text-muted-foreground">{t('licenses.free')}</span>}
                                </TableCell>
                                <TableCell>{s.checked_out_at ?? '—'}</TableCell>
                                <TableCell className="max-w-64 truncate">{s.notes ?? ''}</TableCell>
                                <TableCell className="text-right">
                                    {s.holder && can('licenses.checkin') && (
                                        <Button size="sm" variant="ghost" aria-label={t('licenses.checkin_seat', { name: s.holder.name ?? t('stock.this_holder') })} onClick={() => void checkin(s)}>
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
        { value: 'seats', label: t('licenses.seats'), count: seats.length, panel: seatList },
    ];
    const activity: DetailTab[] = [
        { value: 'history', label: t('history.tab'), panel: <AssetHistory history={history} /> },
    ];

    const expired = license.expiration_date !== null && license.expiration_date <= localToday();
    const state = (
        <span className={license.low ? 'text-destructive inline-flex items-center gap-1 font-medium' : undefined}>
            {license.low && <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />}
            {t('licenses.free_of', { free: license.free_seats, seats: license.seats })}
        </span>
    );

    return (
        <DetailPage
            title={license.name}
            breadcrumbs={[{ label: t('licenses.title'), href: '/app/licenses' }, { label: license.name }]}
            eyebrow={eyebrow}
            leading={<RecordAvatar initials={initialsOf(license.name)} />}
            badges={expired ? <Badge tone="danger">{t('licenses.expired')}</Badge> : undefined}
            actions={(
                <>
                    {can('licenses.edit') && <Button asChild><Link href={`/app/licenses/${license.id}/edit`}>{t('common.edit')}</Link></Button>}
                    {can('licenses.delete') && <DeleteAction label={t('common.delete')} confirmTitle={t('stock.delete_title', { name: license.name })} url={`/app/licenses/${license.id}`} blockedReason={seats.some((s) => s.holder) ? t('licenses.errors.seats_out') : null} />}
                </>
            )}
            band={(
                <StatusBand actions={can('licenses.checkout') ? <CheckoutDialog licenseId={license.id} options={checkoutOptions} disabled={license.free_seats === 0} /> : undefined}>
                    {state}
                </StatusBand>
            )}
            tabs={tabs}
            activity={activity}
            listLabel={t('licenses.sections')}
        />
    );
}

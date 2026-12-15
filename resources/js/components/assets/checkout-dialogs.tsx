import { useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import { LogIn, LogOut } from 'lucide-react';
import { Button, Dialog } from '@noix-dev/brix-react';
import { DisabledReason } from '@/components/disabled-reason';
import { SelectField } from '@/components/form/select-field';
import { ComboboxField } from '@/components/form/combobox-field';
import { UserPicker } from '@/components/form/user-picker';
import { DateField } from '@/components/form/date-field';
import { TextareaField } from '@/components/form/textarea-field';
import { t } from '@/lib/i18n';

type Option = { value: string; label: string };
type AssigneeType = 'user' | 'location' | 'asset';

export interface CheckoutOptions {
    assigneeOptions: Record<AssigneeType, Option[]>;
    userCreateUrl: string;
    deployableStatusOptions: Option[];
    statusOptions: Option[];
    locationOptions: Option[];
    checkoutStatusId: string;
    checkinStatusId: string;
    rtdLocationName: string | null;
}

const targetTypes = (): { value: AssigneeType; label: string }[] => [
    { value: 'user', label: t('common.user') },
    { value: 'location', label: t('common.location') },
    { value: 'asset', label: t('common.asset') },
];

const today = () => new Date().toISOString().slice(0, 10);

interface Props {
    assetId: string;
    checkedOut: boolean;
    /** Why the asset cannot be checked out; null when it can. */
    blocker: string | null;
    options?: CheckoutOptions;
}

/**
 * The check-out or check-in button of an asset, with its dialog. The
 * options (users, locations, statuses) are only loaded when the dialog opens.
 */
export function CheckoutDialogs({ assetId, checkedOut, blocker, options }: Props) {
    const [open, setOpen] = useState(false);

    const openDialog = () => {
        setOpen(true);
        if (!options) router.reload({ only: ['checkoutOptions'] });
    };

    return (
        <>
            {checkedOut ? (
                <Button variant="outline" onClick={openDialog}><LogIn className="h-4 w-4" /> {t('assets.checkin')}</Button>
            ) : (
                <DisabledReason reason={blocker}>
                    {(describedBy) => (
                        <Button variant="outline" onClick={openDialog} disabled={blocker !== null} aria-describedby={describedBy}>
                            <LogOut className="h-4 w-4" /> {t('assets.checkout')}
                        </Button>
                    )}
                </DisabledReason>
            )}

            <Dialog open={open} onOpenChange={setOpen} title={checkedOut ? t('assets.checkin') : t('assets.checkout')} aria-describedby="checkout-dialog-description">
                <div className="space-y-4">
                    <p id="checkout-dialog-description" className="text-sm text-muted-foreground">
                        {!options ? t('common.loading')
                            : checkedOut ? t('assets.checkout_dialog.checkin_desc')
                                : t('assets.checkout_dialog.checkout_desc')}
                    </p>
                    {options && (checkedOut
                        ? <CheckinForm assetId={assetId} options={options} onDone={() => setOpen(false)} />
                        : <CheckoutForm assetId={assetId} options={options} onDone={() => setOpen(false)} />)}
                </div>
            </Dialog>
        </>
    );
}

function NoteField({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string }) {
    return <TextareaField id="note" label={t('common.note')} rows={3} value={value} onChange={onChange} error={error} />;
}

function FormActions({ submitLabel, processing, onCancel }: { submitLabel: string; processing: boolean; onCancel: () => void }) {
    return (
        <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={onCancel}>{t('common.cancel')}</Button>
            <Button type="submit" loading={processing}>{submitLabel}</Button>
        </div>
    );
}

export interface CheckoutData {
    assignee_type: AssigneeType;
    assignee_id: string;
    status_id: string;
    checkout_at: string;
    expected_checkin: string;
    note: string;
}

/** A fresh check-out form: to a user, today, with the "in use" status preselected. */
export const checkoutDefaults = (options: CheckoutOptions): CheckoutData => ({
    assignee_type: 'user',
    assignee_id: '',
    status_id: options.deployableStatusOptions.some((s) => s.value === options.checkoutStatusId) ? options.checkoutStatusId : '',
    checkout_at: today(),
    expected_checkin: '',
    note: '',
});

interface CheckoutFieldsProps {
    data: CheckoutData;
    setData: <K extends keyof CheckoutData>(key: K, value: CheckoutData[K]) => void;
    errors: Partial<Record<string, string>>;
    options: CheckoutOptions;
}

/** The fields of a check-out, shared by the asset dialog and the bulk checkout page. */
export function CheckoutFields({ data, setData, errors, options }: CheckoutFieldsProps) {
    return (
        <>
            <div className="grid grid-cols-2 gap-4">
                <SelectField id="assignee_type" label={t('assets.field.check_out_to')} required options={targetTypes()}
                    value={data.assignee_type}
                    onChange={(v) => { setData('assignee_type', v as AssigneeType); setData('assignee_id', ''); }}
                    error={errors.assignee_type} />
                {data.assignee_type === 'user' ? (
                    <UserPicker id="assignee_id" label={t('common.user')} options={options.assigneeOptions.user} createUrl={options.userCreateUrl}
                        value={data.assignee_id} onChange={(v) => setData('assignee_id', v)} error={errors.assignee_id} />
                ) : (
                    <ComboboxField id="assignee_id" label={data.assignee_type === 'location' ? t('common.location') : t('common.asset')} required
                        options={options.assigneeOptions[data.assignee_type]}
                        value={data.assignee_id} onChange={(v) => setData('assignee_id', v)} error={errors.assignee_id} />
                )}
            </div>
            <SelectField id="status_id" label={t('assets.status_keep')} nullable options={options.deployableStatusOptions}
                value={data.status_id} onChange={(v) => setData('status_id', v)} error={errors.status_id} />
            <div className="grid grid-cols-2 gap-4">
                <DateField id="checkout_at" label={t('assets.checkout_date')} value={data.checkout_at}
                    onChange={(v) => setData('checkout_at', v)} error={errors.checkout_at} />
                <DateField id="expected_checkin" label={t('assets.field.expected_checkin')} value={data.expected_checkin}
                    onChange={(v) => setData('expected_checkin', v)} error={errors.expected_checkin} />
            </div>
            <NoteField value={data.note} onChange={(v) => setData('note', v)} error={errors.note} />
        </>
    );
}

function CheckoutForm({ assetId, options, onDone }: { assetId: string; options: CheckoutOptions; onDone: () => void }) {
    const form = useForm(checkoutDefaults(options));

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(`/app/assets/${assetId}/checkout`, { preserveScroll: true, onSuccess: onDone });
    };

    return (
        <form onSubmit={submit} className="space-y-4">
            <CheckoutFields data={form.data} setData={form.setData} errors={form.errors} options={options} />
            <FormActions submitLabel={t('assets.checkout')} processing={form.processing} onCancel={onDone} />
        </form>
    );
}

function CheckinForm({ assetId, options, onDone }: { assetId: string; options: CheckoutOptions; onDone: () => void }) {
    const form = useForm({
        status_id: options.statusOptions.some((s) => s.value === options.checkinStatusId) ? options.checkinStatusId : '',
        location_id: '',
        checkin_at: today(),
        note: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(`/app/assets/${assetId}/checkin`, { preserveScroll: true, onSuccess: onDone });
    };

    return (
        <form onSubmit={submit} className="space-y-4">
            <SelectField id="status_id" label={t('assets.status_keep')} nullable options={options.statusOptions}
                value={form.data.status_id} onChange={(v) => form.setData('status_id', v)} error={form.errors.status_id} />
            <ComboboxField id="location_id" label={t('common.location')} nullable options={options.locationOptions}
                value={form.data.location_id} onChange={(v) => form.setData('location_id', v)} error={form.errors.location_id}
                hint={options.rtdLocationName
                    ? t('assets.checkout_dialog.hint_default', { location: options.rtdLocationName })
                    : t('assets.checkout_dialog.hint_stays')} />
            <DateField id="checkin_at" label={t('assets.checkin_date')} value={form.data.checkin_at}
                onChange={(v) => form.setData('checkin_at', v)} error={form.errors.checkin_at} />
            <NoteField value={form.data.note} onChange={(v) => form.setData('note', v)} error={form.errors.note} />
            <FormActions submitLabel={t('assets.checkin')} processing={form.processing} onCancel={onDone} />
        </form>
    );
}

import { Link, useForm } from '@inertiajs/react';
import { t } from '@/lib/i18n';
import AppLayout from '@/layouts/app-layout';
import {
    Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Checkbox, EmptyState, Label, RadioGroup,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@noix-dev/brix-react';
import { SelectField } from '@/components/form/select-field';
import { ComboboxField } from '@/components/form/combobox-field';
import { TextareaField } from '@/components/form/textarea-field';
import { UserPicker } from '@/components/form/user-picker';
import { FormError } from '@/components/form/form-error';
import { HandedConsumables, type HandedConsumable } from '@/components/consumables/handed-consumables';
import type { HeldLicense } from '@/components/licenses/held-licenses';
import type { HeldAccessory } from '@/components/accessories/held-accessories';

type Option = { value: string; label: string };
type Action = 'checkin' | 'transfer' | 'keep';
type ItemType = 'asset' | 'license_seat' | 'accessory_checkout';
type Module = 'assets' | 'licenses' | 'accessories';
type Ability = { checkin: boolean; transfer: boolean };

export interface OffboardAsset {
    id: string; name: string; asset_tag: string | null; model_name: string | null; serial: string | null;
    status_name: string | null; location_name: string | null;
}

interface Props {
    user: { id: string; name: string | null; email: string | null; login_enabled: boolean; department_name: string | null };
    assets: OffboardAsset[];
    /** Null when the viewer may not see them. */
    licenses: HeldLicense[] | null;
    accessories: HeldAccessory[] | null;
    consumables: HandedConsumable[] | null;
    /** What the viewer may do per module; the server checks it again. */
    abilities: Record<Module, Ability>;
    canDisableLogin: boolean;
    transferOptions: Option[];
    userCreateUrl: string;
    statusOptions: Option[];
    locationOptions: Option[];
    checkinStatusId: string;
}

interface Row { key: string; type: ItemType; id: string; module: Module; name: string; cells: React.ReactNode[] }

const actionLabel = (action: Action): string => {
    if (action === 'checkin') return t('users.offboard.action_checkin');
    if (action === 'transfer') return t('users.offboard.action_transfer');
    return t('users.offboard.action_keep');
};

const setAllLabel = (action: Action): string => {
    if (action === 'checkin') return t('users.offboard.set_all_checkin');
    if (action === 'transfer') return t('users.offboard.set_all_transfer');
    return t('users.offboard.set_all_keep');
};

/** The actions the viewer may choose for a row of this module; Keep is always possible. */
const allowed = (ability: Ability): Action[] => [
    ...(ability.checkin ? (['checkin'] as const) : []),
    ...(ability.transfer ? (['transfer'] as const) : []),
    'keep',
];

export default function UserOffboard({
    user, assets, licenses, accessories, consumables, abilities, canDisableLogin,
    transferOptions, userCreateUrl, statusOptions, locationOptions, checkinStatusId,
}: Props) {
    const name = user.name ?? user.email ?? t('users.fallback');
    const sections: { title: string; module: Module; empty: string; headers: string[]; rows: Row[] }[] = [
        {
            title: t('common.assets'), module: 'assets', empty: t('users.offboard.no_assets'), headers: [t('common.asset'), t('common.model'), t('common.serial'), t('common.status')],
            rows: assets.map((a) => ({ key: `asset:${a.id}`, type: 'asset', id: a.id, module: 'assets', name: a.name,
                cells: [a.name, a.model_name ?? '—', a.serial ?? '—', a.status_name ?? '—'] })),
        },
        ...(licenses ? [{
            title: t('nav.item.licenses'), module: 'licenses' as const, empty: t('users.no_licenses'), headers: [t('users.offboard.license'), t('users.offboard.checked_out')],
            rows: licenses.map((l): Row => ({ key: `license_seat:${l.seat_id}`, type: 'license_seat', id: l.seat_id, module: 'licenses', name: l.name,
                cells: [l.name, l.checked_out_at ?? '—'] })),
        }] : []),
        ...(accessories ? [{
            title: t('nav.item.accessories'), module: 'accessories' as const, empty: t('users.no_accessories'), headers: [t('users.offboard.accessory'), t('users.offboard.checked_out')],
            rows: accessories.map((c): Row => ({ key: `accessory_checkout:${c.checkout_id}`, type: 'accessory_checkout', id: c.checkout_id, module: 'accessories', name: c.name,
                cells: [c.name, c.checked_out_at ?? '—'] })),
        }] : []),
    ];
    const allRows = sections.flatMap((s) => s.rows);

    const form = useForm({
        actions: Object.fromEntries(allRows.map((r) => [r.key, allowed(abilities[r.module])[0]])) as Record<string, Action>,
        transfer_to: '',
        status_id: statusOptions.some((s) => s.value === checkinStatusId) ? checkinStatusId : '',
        location_id: '',
        note: '',
        disable_login: false,
    });
    const actions = form.data.actions;
    const setAction = (key: string, action: Action) => form.setData('actions', { ...actions, [key]: action });
    const setAll = (rows: Row[], action: Action) => form.setData('actions', {
        ...actions,
        ...Object.fromEntries(rows.filter((r) => allowed(abilities[r.module]).includes(action)).map((r) => [r.key, action])),
    });

    const anyTransfer = allRows.some((r) => actions[r.key] === 'transfer');
    const anyAssetCheckin = allRows.some((r) => r.type === 'asset' && actions[r.key] === 'checkin');
    const chosen = allRows.filter((r) => actions[r.key] !== 'keep');

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.transform((d) => ({
            items: allRows.filter((r) => d.actions[r.key] !== 'keep').map((r) => ({ type: r.type, id: r.id, action: d.actions[r.key] })),
            transfer_to: anyTransfer ? d.transfer_to : null,
            status_id: d.status_id || null,
            location_id: d.location_id || null,
            note: d.note,
            disable_login: canDisableLogin && d.disable_login,
        }));
        form.post(`/app/users/${user.id}/offboard`);
    };

    const errors = form.errors as Record<string, string | undefined>;

    return (
        <AppLayout title={t('users.offboard.title', { name })} breadcrumbs={[{ label: t('nav.item.users'), href: '/app/users' }, { label: name, href: `/app/users/${user.id}` }, { label: t('users.offboarding') }]}
            description={user.department_name ? t('users.offboard.department', { department: user.department_name }) : t('users.offboard.no_department')}>
            <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[3fr_2fr]">
                <div className="space-y-4">
                    <FormError message={errors.items} />
                    {sections.map((section) => {
                        const choices = allowed(abilities[section.module]);
                        return (
                            <Card key={section.module}>
                                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                                    <CardTitle>{section.title} ({section.rows.length})</CardTitle>
                                    {section.rows.length > 0 && (
                                        <div className="flex flex-wrap gap-1">
                                            {choices.map((a) => (
                                                <Button key={a} type="button" size="sm" variant="outline" onClick={() => setAll(section.rows, a)}>
                                                    {setAllLabel(a)}
                                                </Button>
                                            ))}
                                        </div>
                                    )}
                                </CardHeader>
                                <CardContent>
                                    {section.rows.length === 0 ? (
                                        <EmptyState size="block" title={section.empty} />
                                    ) : (
                                        <Table>
                                            <TableHeader>
                                                <TableRow>{section.headers.map((h) => <TableHead key={h}>{h}</TableHead>)}<TableHead>{t('users.offboard.action')}</TableHead></TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {section.rows.map((r) => (
                                                    <TableRow key={r.key}>
                                                        {r.cells.map((c, i) => <TableCell key={i}>{c}</TableCell>)}
                                                        <TableCell>
                                                            <RadioGroup orientation="horizontal" groupLabel={t('users.offboard.action_for', { name: r.name })}
                                                                options={choices.map((a) => ({ value: a, label: actionLabel(a) }))}
                                                                value={actions[r.key]} onValueChange={(a) => setAction(r.key, a as Action)} />
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    )}
                                </CardContent>
                            </Card>
                        );
                    })}
                    {consumables && <HandedConsumables consumables={consumables} />}
                </div>

                <Card className="h-fit">
                    <CardHeader>
                        <CardTitle>{t('users.offboard.heading')}</CardTitle>
                        <CardDescription>{t('users.offboard.description')}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {anyTransfer && (
                            <UserPicker id="transfer_to" label={t('users.offboard.transfer_to')} options={transferOptions} createUrl={userCreateUrl}
                                value={form.data.transfer_to} onChange={(v) => form.setData('transfer_to', v)} error={errors.transfer_to} />
                        )}
                        {anyAssetCheckin && (
                            <>
                                <SelectField id="status_id" label={t('users.offboard.status')} nullable options={statusOptions}
                                    value={form.data.status_id} onChange={(v) => form.setData('status_id', v)} error={errors.status_id}
                                    hint={`${statusOptions.some((s) => s.value === checkinStatusId) ? `${t('users.offboard.status_preset')} ` : ''}${t('users.offboard.status_hint')}`} />
                                <ComboboxField id="location_id" label={t('users.offboard.location')} nullable options={locationOptions}
                                    value={form.data.location_id} onChange={(v) => form.setData('location_id', v)} error={errors.location_id}
                                    hint={t('users.offboard.location_hint')} />
                            </>
                        )}
                        <TextareaField id="note" label={t('common.note')} rows={3} value={form.data.note} onChange={(v) => form.setData('note', v)} error={errors.note}
                            hint={t('users.offboard.note_hint', { name })} />
                        {canDisableLogin && (
                            <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                    <Checkbox id="disable_login" value={form.data.disable_login}
                                        onValueChange={(v) => form.setData('disable_login', v)} />
                                    <Label htmlFor="disable_login">{t('users.offboard.disable_login')}</Label>
                                </div>
                                <FormError message={errors.disable_login} />
                            </div>
                        )}
                        <div className="flex justify-end gap-2 pt-2">
                            <Button type="button" variant="ghost" asChild><Link href={`/app/users/${user.id}`}>{t('common.cancel')}</Link></Button>
                            <Button type="submit" loading={form.processing} disabled={chosen.length === 0 && !form.data.disable_login}>
                                {chosen.length > 0 ? t('users.offboard.submit_count', { count: chosen.length }) : t('users.offboard.submit')}
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </form>
        </AppLayout>
    );
}

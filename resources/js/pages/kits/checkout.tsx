import { Link, useForm } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import {
    Badge, Button, Callout, Card, CardContent, CardDescription, CardHeader, CardTitle,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@noix-dev/brix-react';
import { ComboboxField } from '@/components/form/combobox-field';
import { TextareaField } from '@/components/form/textarea-field';
import { UserPicker } from '@/components/form/user-picker';
import { FormError } from '@/components/form/form-error';
import { lineTypes, type LineType } from './kit-form';
import { t } from '@/lib/i18n';

type Option = { value: string; label: string };

interface Line {
    id: string;
    type: LineType | null;
    name: string | null;
    qty: number;
    available: boolean;
    /** Free assets, seats or units. */
    stock: number;
    /** Model lines only: the assets that can be checked out, and the first `qty` of them. */
    candidates?: Option[];
    preselected?: string[];
}

interface Props {
    kit: { id: string; name: string };
    lines: Line[];
    /** Why the kit cannot be checked out; the server checks again. */
    blocked: string[];
    userOptions: Option[];
    userCreateUrl: string;
}

export default function KitCheckout({ kit, lines, blocked, userOptions, userCreateUrl }: Props) {
    const modelLines = lines.filter((l) => l.type === 'model');
    const otherLines = lines.filter((l) => l.type !== 'model');

    const form = useForm({
        user_id: '',
        // One slot per unit of each model line; '' is an empty slot.
        assets: Object.fromEntries(modelLines.map((l) => [
            l.id, Array.from({ length: l.qty }, (_, i) => l.preselected?.[i] ?? ''),
        ])) as Record<string, string[]>,
        note: '',
    });
    const assets = form.data.assets;
    const chosen = Object.values(assets).flat().filter((v) => v !== '');
    const setAsset = (lineId: string, slot: number, value: string) =>
        form.setData('assets', { ...assets, [lineId]: assets[lineId].map((v, i) => (i === slot ? value : v)) });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.transform((d) => ({
            user_id: d.user_id,
            assets: Object.fromEntries(Object.entries(d.assets).map(([id, ids]) => [id, ids.filter((v) => v !== '')])),
            note: d.note,
        }));
        form.post(`/app/kits/${kit.id}/checkout`);
    };

    const errors = form.errors as Record<string, string | undefined>;
    const typeLabel = (type: LineType | null) => lineTypes().find((o) => o.value === type)?.label ?? '—';
    const complete = form.data.user_id !== '' && chosen.length === modelLines.reduce((n, l) => n + l.qty, 0);

    return (
        <AppLayout title={t('kits.checkout_title', { name: kit.name })} breadcrumbs={[{ label: t('nav.item.kits'), href: '/app/kits' }, { label: kit.name, href: `/app/kits/${kit.id}` }, { label: t('kits.checkout') }]}>
            {blocked.length > 0 && (
                <Callout role="alert" tone="danger" title={t('kits.blocked')} className="mb-4">
                    <ul className="list-disc pl-5">{blocked.map((b) => <li key={b}>{b}</li>)}</ul>
                </Callout>
            )}

            <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[3fr_2fr]">
                <div className="space-y-4">
                    <FormError message={errors.kit} />
                    {modelLines.map((line) => (
                        <Card key={line.id}>
                            <CardHeader>
                                <CardTitle>{line.name ?? '—'} × {line.qty}</CardTitle>
                                <CardDescription>{line.available ? t('kits.stock_available', { stock: line.stock }) : t('common.deleted')}</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {assets[line.id].map((value, slot) => (
                                    <ComboboxField key={slot} id={`asset_${line.id}_${slot}`} label={`${line.name ?? t('common.asset')} ${slot + 1}`} nullable
                                        options={(line.candidates ?? []).filter((o) => o.value === value || !chosen.includes(o.value))}
                                        value={value} onChange={(v) => setAsset(line.id, slot, v)} />
                                ))}
                            </CardContent>
                        </Card>
                    ))}
                    <FormError message={errors.assets} />
                    {otherLines.length > 0 && (
                        <Card>
                            <CardContent>
                                <Table>
                                    <TableHeader>
                                        <TableRow><TableHead>{t('common.type')}</TableHead><TableHead>{t('common.item')}</TableHead><TableHead>{t('common.quantity')}</TableHead><TableHead>{t('kits.stock')}</TableHead></TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {otherLines.map((l) => (
                                            <TableRow key={l.id}>
                                                <TableCell>{typeLabel(l.type)}</TableCell>
                                                <TableCell>{l.name ?? '—'}</TableCell>
                                                <TableCell>{l.qty}</TableCell>
                                                <TableCell>
                                                    <Badge tone={l.available && l.stock >= l.qty ? 'neutral' : 'danger'}>{l.available ? t('kits.in_stock', { stock: l.stock }) : t('common.deleted')}</Badge>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>
                    )}
                </div>

                <Card className="h-fit">
                    <CardHeader>
                        <CardTitle>{t('kits.checkout')}</CardTitle>
                        <CardDescription>{t('kits.checkout_desc')}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <UserPicker id="user_id" label={t('common.user')} options={userOptions} createUrl={userCreateUrl}
                            value={form.data.user_id} onChange={(v) => form.setData('user_id', v)} error={errors.user_id} />
                        <TextareaField id="note" label={t('common.note')} rows={3} value={form.data.note} onChange={(v) => form.setData('note', v)} error={errors.note}
                            hint={t('kits.note_hint', { name: kit.name })} />
                        <div className="flex justify-end gap-2 pt-2">
                            <Button type="button" variant="ghost" asChild><Link href={`/app/kits/${kit.id}`}>{t('common.cancel')}</Link></Button>
                            <Button type="submit" loading={form.processing} disabled={blocked.length > 0 || !complete}>{t('kits.checkout_kit')}</Button>
                        </div>
                    </CardContent>
                </Card>
            </form>
        </AppLayout>
    );
}

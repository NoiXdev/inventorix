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
import { LINE_TYPES, type LineType } from './kit-form';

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
    const typeLabel = (type: LineType | null) => LINE_TYPES.find((t) => t.value === type)?.label ?? '—';
    const complete = form.data.user_id !== '' && chosen.length === modelLines.reduce((n, l) => n + l.qty, 0);

    return (
        <AppLayout title={`Check out ${kit.name}`} breadcrumbs={[{ label: 'Kits', href: '/app/kits' }, { label: kit.name, href: `/app/kits/${kit.id}` }, { label: 'Check out' }]}>
            {blocked.length > 0 && (
                <Callout role="alert" tone="danger" title="The kit cannot be checked out:" className="mb-4">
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
                                <CardDescription>{line.available ? `${line.stock} available` : 'Deleted'}</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {assets[line.id].map((value, slot) => (
                                    <ComboboxField key={slot} id={`asset_${line.id}_${slot}`} label={`${line.name ?? 'Asset'} ${slot + 1}`} nullable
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
                                        <TableRow><TableHead>Type</TableHead><TableHead>Item</TableHead><TableHead>Quantity</TableHead><TableHead>Stock</TableHead></TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {otherLines.map((l) => (
                                            <TableRow key={l.id}>
                                                <TableCell>{typeLabel(l.type)}</TableCell>
                                                <TableCell>{l.name ?? '—'}</TableCell>
                                                <TableCell>{l.qty}</TableCell>
                                                <TableCell>
                                                    <Badge tone={l.available && l.stock >= l.qty ? 'neutral' : 'danger'}>{l.available ? `${l.stock} in stock` : 'Deleted'}</Badge>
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
                        <CardTitle>Check out</CardTitle>
                        <CardDescription>Everything is checked out together. If one item fails, nothing is changed.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <UserPicker id="user_id" label="User" options={userOptions} createUrl={userCreateUrl}
                            value={form.data.user_id} onChange={(v) => form.setData('user_id', v)} error={errors.user_id} />
                        <TextareaField id="note" label="Note" rows={3} value={form.data.note} onChange={(v) => form.setData('note', v)} error={errors.note}
                            hint={`Recorded on every item as “Kit: ${kit.name}”, followed by this note.`} />
                        <div className="flex justify-end gap-2 pt-2">
                            <Button type="button" variant="ghost" asChild><Link href={`/app/kits/${kit.id}`}>Cancel</Link></Button>
                            <Button type="submit" loading={form.processing} disabled={blocked.length > 0 || !complete}>Check out kit</Button>
                        </div>
                    </CardContent>
                </Card>
            </form>
        </AppLayout>
    );
}

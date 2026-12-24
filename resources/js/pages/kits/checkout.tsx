import { useForm } from '@inertiajs/react';
import { Badge, Callout } from '@noix-dev/brix-react';
import { FormPage, FormSection, saveBarState } from '@/components/page/form-page';
import { useRecordEyebrow } from '@/hooks/use-nav-entry';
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

    const eyebrow = useRecordEyebrow(kit.name, `/app/kits/${kit.id}`);
    const hasErrors = Object.keys(form.errors).length > 0;

    return (
        <FormPage
            title={t('kits.checkout_title', { name: kit.name })}
            breadcrumbs={[{ label: t('nav.item.kits'), href: '/app/kits' }, { label: kit.name, href: `/app/kits/${kit.id}` }, { label: t('kits.checkout') }]}
            eyebrow={eyebrow} cancelHref={`/app/kits/${kit.id}`} onSubmit={submit}
            state={saveBarState({ processing: form.processing, isDirty: false, hasErrors })}
            error={hasErrors ? t('common.form_has_errors') : undefined}
            action={{ label: t('kits.checkout_kit'), disabled: blocked.length > 0 || !complete }}
        >
            <FormSection title={t('kits.contents')}>
                <div className="space-y-3 md:col-span-2">
                    {blocked.length > 0 && (
                        <Callout role="alert" tone="danger" title={t('kits.blocked')}>
                            <ul className="list-disc pl-5">{blocked.map((b) => <li key={b}>{b}</li>)}</ul>
                        </Callout>
                    )}
                    <FormError message={errors.kit} />
                    {modelLines.map((line) => (
                        <div key={line.id} className="space-y-3 rounded-lg border border-border p-4">
                            <div>
                                <p className="font-medium">{line.name ?? '—'} × {line.qty}</p>
                                <p className="text-sm text-muted-foreground">{line.available ? t('kits.stock_available', { stock: line.stock }) : t('common.deleted')}</p>
                            </div>
                            {assets[line.id].map((value, slot) => (
                                <ComboboxField key={slot} id={`asset_${line.id}_${slot}`} label={`${line.name ?? t('common.asset')} ${slot + 1}`} nullable
                                    options={(line.candidates ?? []).filter((o) => o.value === value || !chosen.includes(o.value))}
                                    value={value} onChange={(v) => setAsset(line.id, slot, v)} />
                            ))}
                        </div>
                    ))}
                    <FormError message={errors.assets} />
                    {otherLines.map((l) => (
                        <div key={l.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-border p-4">
                            <span className="text-sm text-muted-foreground">{typeLabel(l.type)}</span>
                            <span className="font-medium">{l.name ?? '—'}</span>
                            <span>× {l.qty}</span>
                            <span className="ml-auto">
                                <Badge tone={l.available && l.stock >= l.qty ? 'neutral' : 'danger'}>{l.available ? t('kits.in_stock', { stock: l.stock }) : t('common.deleted')}</Badge>
                            </span>
                        </div>
                    ))}
                </div>
            </FormSection>

            <FormSection title={t('kits.checkout')} description={t('kits.checkout_desc')}>
                <div className="md:col-span-2">
                    <UserPicker id="user_id" label={t('common.user')} options={userOptions} createUrl={userCreateUrl}
                        value={form.data.user_id} onChange={(v) => form.setData('user_id', v)} error={errors.user_id} />
                </div>
                <div className="md:col-span-2">
                    <TextareaField id="note" label={t('common.note')} rows={3} value={form.data.note} onChange={(v) => form.setData('note', v)} error={errors.note}
                        hint={t('kits.note_hint', { name: kit.name })} />
                </div>
            </FormSection>
        </FormPage>
    );
}

import { useForm } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@noix-dev/brix-react';
import { TextField } from '@/components/form/text-field';
import { TextareaField } from '@/components/form/textarea-field';
import { NumberField } from '@/components/form/number-field';
import { ComboboxField } from '@/components/form/combobox-field';
import { SelectField } from '@/components/form/select-field';
import { FormPage, FormSection, saveBarState } from '@/components/page/form-page';
import { t } from '@/lib/i18n';
import type { BreadcrumbItem } from '@/types';

export type Option = { value: string; label: string };
export type LineType = 'model' | 'license' | 'accessory' | 'consumable';

export const lineTypes = (): { value: LineType; label: string }[] => [
    { value: 'model', label: t('kits.type.model') },
    { value: 'license', label: t('acceptance.type.license') },
    { value: 'accessory', label: t('acceptance.type.accessory') },
    { value: 'consumable', label: t('acceptance.type.consumable') },
];

export interface KitOptions {
    modelOptions: Option[];
    licenseOptions: Option[];
    accessoryOptions: Option[];
    consumableOptions: Option[];
}

export interface KitInitial {
    id: string;
    name: string;
    notes: string | null;
    items: { type: LineType; id: string; qty: number }[];
}

interface Line { type: LineType; id: string; qty: string }

interface Props {
    initial?: KitInitial;
    options: KitOptions;
    submitUrl: string;
    method: 'post' | 'put';
    title: string;
    breadcrumbs: BreadcrumbItem[];
    eyebrow: { label: string; href: string };
    cancelHref: string;
}

export function KitForm({ initial, options, submitUrl, method, title, breadcrumbs, eyebrow, cancelHref }: Props) {
    const form = useForm({
        name: initial?.name ?? '',
        notes: initial?.notes ?? '',
        items: (initial?.items ?? []).map((l): Line => ({ type: l.type, id: l.id, qty: String(l.qty) })),
    });

    const optionsFor = (type: LineType): Option[] => options[`${type}Options` as const];
    const errors = form.errors as Record<string, string | undefined>;
    const setLine = (index: number, patch: Partial<Line>) =>
        form.setData('items', form.data.items.map((l, i) => (i === index ? { ...l, ...patch } : l)));

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (method === 'put') form.put(submitUrl);
        else form.post(submitUrl);
    };

    const hasErrors = Object.keys(form.errors).length > 0;

    return (
        <FormPage title={title} breadcrumbs={breadcrumbs} eyebrow={eyebrow} cancelHref={cancelHref}
            onSubmit={submit} onDiscard={() => form.reset()}
            state={saveBarState({ processing: form.processing, isDirty: form.isDirty, hasErrors })}
            error={hasErrors ? t('common.form_has_errors') : undefined}>
            <FormSection title={t('kits.general')}>
                <div className="md:col-span-2">
                    <TextField id="name" label={t('common.name')} required autoFocus
                        value={form.data.name} onChange={(v) => form.setData('name', v)} error={form.errors.name} />
                </div>
                <div className="md:col-span-2">
                    <TextareaField id="notes" label={t('common.notes')} rows={4}
                        value={form.data.notes} onChange={(v) => form.setData('notes', v)} error={form.errors.notes} />
                </div>
            </FormSection>

            <FormSection title={t('kits.contents')} description={t('kits.contents_desc')}>
                <div className="space-y-4 md:col-span-2">
                    {form.data.items.length === 0 && <p className="text-sm text-muted-foreground">{t('kits.empty')}</p>}
                    {form.data.items.map((line, i) => (
                        <div key={i} className="grid items-start gap-3 md:grid-cols-[12rem_1fr_7rem_auto]" data-testid="kit-line">
                            <SelectField id={`items_${i}_type`} label={t('common.type')} options={lineTypes()}
                                value={line.type} onChange={(v) => setLine(i, { type: v as LineType, id: '' })} error={errors[`items.${i}.type`]} />
                            <ComboboxField id={`items_${i}_id`} label={t('common.item')} required options={optionsFor(line.type)}
                                value={line.id} onChange={(v) => setLine(i, { id: v })} error={errors[`items.${i}.id`]} />
                            <NumberField id={`items_${i}_qty`} label={t('common.quantity')} required step="1" min="1" max="999"
                                value={line.qty} onChange={(v) => setLine(i, { qty: v })} error={errors[`items.${i}.qty`]} />
                            <Button type="button" variant="ghost" size="icon" className="mt-8" aria-label={t('kits.remove_line')}
                                onClick={() => form.setData('items', form.data.items.filter((_, n) => n !== i))}>
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </div>
                    ))}
                    <div>
                        <Button type="button" variant="outline"
                            onClick={() => form.setData('items', [...form.data.items, { type: 'model', id: '', qty: '1' }])}>
                            <Plus className="h-4 w-4" /> {t('kits.add_line')}
                        </Button>
                    </div>
                </div>
            </FormSection>
        </FormPage>
    );
}

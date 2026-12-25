import { useForm } from '@inertiajs/react';
import { t } from '@/lib/i18n';
import { ArrowDown, ArrowUp, X } from 'lucide-react';
import { Badge, Button, Switch } from '@noix-dev/brix-react';
import { TextField } from '@/components/form/text-field';
import { SelectField } from '@/components/form/select-field';
import { FormError } from '@/components/form/form-error';
import { FormPage, FormSection, saveBarState } from '@/components/page/form-page';
import type { BreadcrumbItem } from '@/types';

export interface AvailableField { id: string; name: string; element_label: string | null; auto_add_to_fieldsets: boolean }
export interface SelectedField { id: string; required: boolean }
export interface CustomFieldsetInitial { id: string; name: string; fields: SelectedField[] }

interface Props {
    initial?: CustomFieldsetInitial;
    initialFields?: SelectedField[];
    availableFields: AvailableField[];
    submitUrl: string;
    method: 'post' | 'put';
    title: string;
    breadcrumbs: BreadcrumbItem[];
    eyebrow: { label: string; href: string };
    cancelHref: string;
}

export function CustomFieldsetForm({ initial, initialFields = [], availableFields, submitUrl, method, title, breadcrumbs, eyebrow, cancelHref }: Props) {
    const form = useForm({
        name: initial?.name ?? '',
        fields: initial?.fields ?? initialFields,
    });
    const byId = new Map(availableFields.map((f) => [f.id, f]));
    const unselected = availableFields
        .filter((f) => !form.data.fields.some((s) => s.id === f.id))
        .map((f) => ({ value: f.id, label: f.name }));

    const setFields = (fields: SelectedField[]) => form.setData('fields', fields);
    const move = (index: number, by: -1 | 1) => {
        const next = [...form.data.fields];
        [next[index], next[index + by]] = [next[index + by], next[index]];
        setFields(next);
    };
    // Per-row errors arrive as fields.N.id / fields.N.required; surface them all in one place.
    const fieldErrors = Object.entries(form.errors).filter(([key]) => key.startsWith('fields')).map(([, message]) => message);

    const submit = (e: React.FormEvent) => { e.preventDefault(); form.submit(method, submitUrl); };

    const hasErrors = Object.keys(form.errors).length > 0;

    return (
        <FormPage title={title} breadcrumbs={breadcrumbs} eyebrow={eyebrow} cancelHref={cancelHref}
            onSubmit={submit} onDiscard={() => form.reset()}
            state={saveBarState({ processing: form.processing, isDirty: form.isDirty, hasErrors })}
            error={hasErrors ? t('common.form_has_errors') : undefined}>
            <FormSection title={t('common.general')}>
                <div className="md:col-span-2">
                    <TextField id="name" label={t('common.name')} required autoFocus
                        value={form.data.name} onChange={(v) => form.setData('name', v)} error={form.errors.name} />
                </div>
            </FormSection>

            <FormSection title={t('fieldsets.fields')} description={t('fieldsets.fields_description')}>
                <div className="grid gap-4 md:col-span-2">
                    {form.data.fields.length > 0 ? (
                        <ol className="divide-y rounded-md border">
                            {form.data.fields.map((selected, i) => {
                                const field = byId.get(selected.id);
                                return (
                                    <li key={selected.id} className="flex items-center gap-3 px-3 py-2">
                                        <span className="w-6 text-sm text-muted-foreground">{i + 1}.</span>
                                        <span className="min-w-0 flex-1 truncate">{field?.name ?? t('fieldsets.unknown_field')}</span>
                                        {field?.element_label && <Badge>{field.element_label}</Badge>}
                                        <label className="flex items-center gap-2 text-sm">
                                            <Switch value={selected.required} aria-label={t('fieldsets.field_required', { name: field?.name ?? '' })}
                                                onValueChange={(v) => setFields(form.data.fields.map((f, j) => (j === i ? { ...f, required: v } : f)))} />
                                            {t('fieldsets.required')}
                                        </label>
                                        <div className="flex gap-1">
                                            <Button type="button" variant="ghost" size="icon" disabled={i === 0} onClick={() => move(i, -1)} aria-label={t('fieldsets.move_up')} tooltip><ArrowUp className="h-4 w-4" /></Button>
                                            <Button type="button" variant="ghost" size="icon" disabled={i === form.data.fields.length - 1} onClick={() => move(i, 1)} aria-label={t('fieldsets.move_down')} tooltip><ArrowDown className="h-4 w-4" /></Button>
                                            <Button type="button" variant="ghost" size="icon" onClick={() => setFields(form.data.fields.filter((_, j) => j !== i))} aria-label={t('fieldsets.remove_name', { name: field?.name ?? '' })} tooltip><X className="h-4 w-4" /></Button>
                                        </div>
                                    </li>
                                );
                            })}
                        </ol>
                    ) : (
                        <p className="text-sm text-muted-foreground">{t('fieldsets.no_fields')}</p>
                    )}
                    {fieldErrors.map((message) => <FormError key={message} message={message} />)}
                </div>
                {unselected.length > 0 && (
                    <div>
                        <SelectField id="add_field" label={t('fieldsets.add_field')} options={unselected} value="" placeholder={t('fieldsets.choose_field')}
                            onChange={(id) => setFields([...form.data.fields, { id, required: false }])} />
                    </div>
                )}
            </FormSection>
        </FormPage>
    );
}

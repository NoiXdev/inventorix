import { useForm } from '@inertiajs/react';
import { t } from '@/lib/i18n';
import { TextField } from '@/components/form/text-field';
import { TextareaField } from '@/components/form/textarea-field';
import { SelectField } from '@/components/form/select-field';
import { SwitchField } from '@/components/form/switch-field';
import { FormPage, FormSection, saveBarState } from '@/components/page/form-page';
import type { BreadcrumbItem } from '@/types';

export type Option = { value: string; label: string };

export interface StatusLabelInitial {
    id: string;
    name: string | null;
    type: string;
    notes: string | null;
    show_in_nav: boolean;
    default_label: boolean;
    system: boolean;
}

interface Props {
    initial?: StatusLabelInitial;
    typeOptions: Option[];
    submitUrl: string;
    method: 'post' | 'put';
    title: string;
    breadcrumbs: BreadcrumbItem[];
    eyebrow: { label: string; href: string };
    cancelHref: string;
}

export function StatusLabelForm({ initial, typeOptions, submitUrl, method, title, breadcrumbs, eyebrow, cancelHref }: Props) {
    const form = useForm({
        name: initial?.name ?? '',
        type: initial?.type ?? 'deployable',
        notes: initial?.notes ?? '',
        show_in_nav: initial?.show_in_nav ?? false,
        default_label: initial?.default_label ?? false,
    });

    const submit = (e: React.FormEvent) => { e.preventDefault(); form.submit(method, submitUrl); };

    const hasErrors = Object.keys(form.errors).length > 0;

    return (
        <FormPage title={title} breadcrumbs={breadcrumbs} eyebrow={eyebrow} cancelHref={cancelHref}
            onSubmit={submit} onDiscard={() => form.reset()}
            state={saveBarState({ processing: form.processing, isDirty: form.isDirty, hasErrors })}
            error={hasErrors ? t('common.form_has_errors') : undefined}>
            <FormSection title={t('common.general')}
                description={initial?.system ? t('status_labels.system_description') : undefined}>
                <div className="md:col-span-2">
                    <TextField id="name" label={t('common.name')} required autoFocus
                        value={form.data.name} onChange={(v) => form.setData('name', v)} error={form.errors.name} />
                </div>
                <SelectField id="type" label={t('status_labels.status_type')} required options={typeOptions}
                    value={form.data.type} onChange={(v) => form.setData('type', v)} error={form.errors.type} />
                <SwitchField id="default_label" label={t('status_labels.default_for_new')}
                    description={t('status_labels.default_for_new_description')}
                    checked={form.data.default_label} onChange={(v) => form.setData('default_label', v)} error={form.errors.default_label} />
                <SwitchField id="show_in_nav" label={t('status_labels.show_in_nav')}
                    description={t('status_labels.show_in_nav_description')}
                    checked={form.data.show_in_nav} onChange={(v) => form.setData('show_in_nav', v)} error={form.errors.show_in_nav} />
            </FormSection>

            <FormSection title={t('common.notes')}>
                <div className="md:col-span-2">
                    <TextareaField id="notes" label={t('common.notes')} rows={5}
                        value={form.data.notes} onChange={(v) => form.setData('notes', v)} error={form.errors.notes} />
                </div>
            </FormSection>
        </FormPage>
    );
}

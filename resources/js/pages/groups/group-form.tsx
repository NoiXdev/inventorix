import { useForm } from '@inertiajs/react';
import { t } from '@/lib/i18n';
import { TextField } from '@/components/form/text-field';
import { TextareaField } from '@/components/form/textarea-field';
import { FormPage, FormSection, saveBarState } from '@/components/page/form-page';
import { FormError } from '@/components/form/form-error';
import { PermissionMatrix, type CatalogueSection } from '@/components/permissions/permission-matrix';
import type { BreadcrumbItem } from '@/types';
import type { Group } from './types';

interface Props {
    initial?: Group;
    catalogue: CatalogueSection[];
    submitUrl: string;
    method: 'post' | 'put';
    title: string;
    breadcrumbs: BreadcrumbItem[];
    eyebrow: { label: string; href: string };
    cancelHref: string;
}

export function GroupForm({ initial, catalogue, submitUrl, method, title, breadcrumbs, eyebrow, cancelHref }: Props) {
    const form = useForm({
        name: initial?.name ?? '',
        notes: initial?.notes ?? '',
        permissions: (initial?.permissions ?? {}) as Record<string, 1 | -1>,
    });
    const submit = (e: React.FormEvent) => { e.preventDefault(); form.submit(method, submitUrl); };
    const permissionError = Object.entries(form.errors).find(([k]) => k === 'permissions' || k.startsWith('permissions.'))?.[1];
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
                <div className="md:col-span-2">
                    <TextareaField id="notes" label={t('common.notes')} rows={3}
                        value={form.data.notes} onChange={(v) => form.setData('notes', v)} error={form.errors.notes} />
                </div>
            </FormSection>
            <FormSection title={t('common.permissions')} description={t('groups.permissions_description')}>
                <div className="md:col-span-2">
                    <PermissionMatrix catalogue={catalogue} mode="grant" value={form.data.permissions}
                        onChange={(v) => form.setData('permissions', v)} />
                    <FormError message={permissionError} />
                </div>
            </FormSection>
        </FormPage>
    );
}

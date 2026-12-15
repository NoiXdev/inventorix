import { useForm } from '@inertiajs/react';
import { t } from '@/lib/i18n';
import { Button } from '@noix-dev/brix-react';
import { TextField } from '@/components/form/text-field';
import { TextareaField } from '@/components/form/textarea-field';
import { FormCard, FormCardContent, FormCardHeader } from '@/components/form/form-card';
import { FormError } from '@/components/form/form-error';
import { PermissionMatrix, type CatalogueSection } from '@/components/permissions/permission-matrix';
import type { Group } from './types';

interface Props { initial?: Group; catalogue: CatalogueSection[]; submitUrl: string; method: 'post' | 'put'; }

export function GroupForm({ initial, catalogue, submitUrl, method }: Props) {
    const form = useForm({
        name: initial?.name ?? '',
        notes: initial?.notes ?? '',
        permissions: (initial?.permissions ?? {}) as Record<string, 1 | -1>,
    });
    const submit = (e: React.FormEvent) => { e.preventDefault(); form.submit(method, submitUrl); };
    const permissionError = Object.entries(form.errors).find(([k]) => k === 'permissions' || k.startsWith('permissions.'))?.[1];
    return (
        <form onSubmit={submit} className="space-y-6">
            <FormCard>
                <FormCardHeader title={t('common.general')} />
                <FormCardContent>
                    <TextField id="name" label={t('common.name')} required autoFocus
                        value={form.data.name} onChange={(v) => form.setData('name', v)} error={form.errors.name} />
                    <TextareaField id="notes" label={t('common.notes')} rows={3}
                        value={form.data.notes} onChange={(v) => form.setData('notes', v)} error={form.errors.notes} />
                </FormCardContent>
            </FormCard>
            <FormCard>
                <FormCardHeader title={t('common.permissions')} description={t('groups.permissions_description')} />
                <FormCardContent>
                    <div className="md:col-span-2">
                        <PermissionMatrix catalogue={catalogue} mode="grant" value={form.data.permissions}
                            onChange={(v) => form.setData('permissions', v)} />
                        <FormError message={permissionError} />
                    </div>
                </FormCardContent>
            </FormCard>
            <div className="flex gap-2">
                <Button type="submit" loading={form.processing}>{t('common.save')}</Button>
                <Button type="button" variant="ghost" onClick={() => history.back()}>{t('common.cancel')}</Button>
            </div>
        </form>
    );
}

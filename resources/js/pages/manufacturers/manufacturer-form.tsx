import { useForm } from '@inertiajs/react';
import { t } from '@/lib/i18n';
import { Button } from '@noix-dev/brix-react';
import { TextField } from '@/components/form/text-field';
import { TextareaField } from '@/components/form/textarea-field';
import { FileField } from '@/components/form/file-field';
import { FormCard, FormCardContent, FormCardHeader } from '@/components/form/form-card';

export interface ManufacturerInitial {
    id: string;
    name: string;
    url: string | null;
    support_url: string | null;
    warranty_lookup_url: string | null;
    support_phone: string | null;
    support_email: string | null;
    notes: string | null;
    image_url: string | null;
}

interface Props {
    initial?: ManufacturerInitial;
    submitUrl: string;
    method: 'post' | 'put';
}

export function ManufacturerForm({ initial, submitUrl, method }: Props) {
    const form = useForm({
        name: initial?.name ?? '',
        url: initial?.url ?? '',
        support_url: initial?.support_url ?? '',
        warranty_lookup_url: initial?.warranty_lookup_url ?? '',
        support_phone: initial?.support_phone ?? '',
        support_email: initial?.support_email ?? '',
        notes: initial?.notes ?? '',
        image: null as File | null,
        remove_image: false,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        // Always POST with forceFormData: Inertia cannot send a file over PUT,
        // so an update is method-spoofed. remove_image goes out as '1'/'0'
        // rather than a boolean so the server's `boolean` rule matches whatever
        // Inertia's FormData serialisation does with it.
        form.transform((data) => ({
            ...data,
            remove_image: data.remove_image ? '1' : '0',
            ...(method === 'put' ? { _method: 'put' } : {}),
        }));

        form.post(submitUrl, { forceFormData: true });
    };

    return (
        <form onSubmit={submit} className="space-y-6">
            <FormCard>
                <FormCardHeader title={t('common.general')} />
                <FormCardContent className="md:grid-cols-2">
                    <TextField id="name" label={t('common.name')} required autoFocus
                        value={form.data.name} onChange={(v) => form.setData('name', v)}
                        error={form.errors.name} />
                    <FileField id="image" label={t('form.logo')}
                        value={form.data.image}
                        onChange={(file) => form.setData((d) => ({ ...d, image: file, remove_image: false }))}
                        accept="image/png,image/jpeg,image/webp"
                        hint={t('form.image_hint')}
                        currentUrl={initial?.image_url ?? null}
                        currentRemoved={form.data.remove_image}
                        onRemoveCurrent={() => form.setData('remove_image', true)}
                        error={form.errors.image} />
                </FormCardContent>
            </FormCard>

            <FormCard>
                <FormCardHeader title={t('manufacturers.links')} />
                <FormCardContent className="md:grid-cols-3">
                    <TextField id="url" label={t('common.website')}
                        value={form.data.url} onChange={(v) => form.setData('url', v)}
                        error={form.errors.url} />
                    <TextField id="support_url" label={t('manufacturers.support_page')}
                        value={form.data.support_url} onChange={(v) => form.setData('support_url', v)}
                        error={form.errors.support_url} />
                    <TextField id="warranty_lookup_url" label={t('manufacturers.warranty_lookup')}
                        value={form.data.warranty_lookup_url} onChange={(v) => form.setData('warranty_lookup_url', v)}
                        error={form.errors.warranty_lookup_url} />
                </FormCardContent>
            </FormCard>

            <FormCard>
                <FormCardHeader title={t('manufacturers.support_contact')} />
                <FormCardContent className="md:grid-cols-2">
                    <TextField id="support_phone" label={t('common.phone')}
                        value={form.data.support_phone} onChange={(v) => form.setData('support_phone', v)}
                        error={form.errors.support_phone} />
                    <TextField id="support_email" label={t('form.email')}
                        value={form.data.support_email} onChange={(v) => form.setData('support_email', v)}
                        error={form.errors.support_email} />
                </FormCardContent>
            </FormCard>

            <FormCard>
                <FormCardHeader title={t('common.notes')} />
                <FormCardContent>
                    <TextareaField id="notes" label={t('common.notes')} rows={5}
                        value={form.data.notes} onChange={(v) => form.setData('notes', v)}
                        error={form.errors.notes} />
                </FormCardContent>
            </FormCard>

            <div className="flex gap-2">
                <Button type="submit" loading={form.processing}>{t('common.save')}</Button>
                <Button type="button" variant="ghost" onClick={() => history.back()}>{t('common.cancel')}</Button>
            </div>
        </form>
    );
}

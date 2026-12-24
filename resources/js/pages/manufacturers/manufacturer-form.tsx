import { useForm } from '@inertiajs/react';
import { t } from '@/lib/i18n';
import { TextField } from '@/components/form/text-field';
import { TextareaField } from '@/components/form/textarea-field';
import { FileField } from '@/components/form/file-field';
import { FormPage, FormSection, saveBarState } from '@/components/page/form-page';
import type { BreadcrumbItem } from '@/types';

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
    title: string;
    breadcrumbs: BreadcrumbItem[];
    eyebrow: { label: string; href: string };
    cancelHref: string;
}

export function ManufacturerForm({ initial, submitUrl, method, title, breadcrumbs, eyebrow, cancelHref }: Props) {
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

    const hasErrors = Object.keys(form.errors).length > 0;

    return (
        <FormPage title={title} breadcrumbs={breadcrumbs} eyebrow={eyebrow} cancelHref={cancelHref}
            onSubmit={submit} onDiscard={() => form.reset()}
            state={saveBarState({ processing: form.processing, isDirty: form.isDirty, hasErrors })}
            error={hasErrors ? t('common.form_has_errors') : undefined}>
            <FormSection title={t('common.general')}>
                <div className="md:col-span-2">
                    <TextField id="name" label={t('common.name')} required autoFocus
                        value={form.data.name} onChange={(v) => form.setData('name', v)}
                        error={form.errors.name} />
                </div>
                <FileField id="image" label={t('form.logo')}
                    value={form.data.image}
                    onChange={(file) => form.setData((d) => ({ ...d, image: file, remove_image: false }))}
                    accept="image/png,image/jpeg,image/webp"
                    hint={t('form.image_hint')}
                    currentUrl={initial?.image_url ?? null}
                    currentRemoved={form.data.remove_image}
                    onRemoveCurrent={() => form.setData('remove_image', true)}
                    error={form.errors.image} />
            </FormSection>

            <FormSection title={t('manufacturers.links')}>
                <TextField id="url" label={t('common.website')}
                    value={form.data.url} onChange={(v) => form.setData('url', v)}
                    error={form.errors.url} />
                <TextField id="support_url" label={t('manufacturers.support_page')}
                    value={form.data.support_url} onChange={(v) => form.setData('support_url', v)}
                    error={form.errors.support_url} />
                <div className="md:col-span-2">
                    <TextField id="warranty_lookup_url" label={t('manufacturers.warranty_lookup')}
                        value={form.data.warranty_lookup_url} onChange={(v) => form.setData('warranty_lookup_url', v)}
                        error={form.errors.warranty_lookup_url} />
                </div>
            </FormSection>

            <FormSection title={t('manufacturers.support_contact')}>
                <TextField id="support_phone" label={t('common.phone')}
                    value={form.data.support_phone} onChange={(v) => form.setData('support_phone', v)}
                    error={form.errors.support_phone} />
                <TextField id="support_email" label={t('form.email')}
                    value={form.data.support_email} onChange={(v) => form.setData('support_email', v)}
                    error={form.errors.support_email} />
            </FormSection>

            <FormSection title={t('common.notes')}>
                <div className="md:col-span-2">
                    <TextareaField id="notes" label={t('common.notes')} rows={5}
                        value={form.data.notes} onChange={(v) => form.setData('notes', v)}
                        error={form.errors.notes} />
                </div>
            </FormSection>
        </FormPage>
    );
}

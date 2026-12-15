import { useForm } from '@inertiajs/react';
import { t } from '@/lib/i18n';
import { Button } from '@noix-dev/brix-react';
import { TextField } from '@/components/form/text-field';
import { TextareaField } from '@/components/form/textarea-field';
import { ComboboxField } from '@/components/form/combobox-field';
import { FileField } from '@/components/form/file-field';
import { FormCard, FormCardContent, FormCardHeader } from '@/components/form/form-card';

export type Option = { value: string; label: string };

export interface SupplierInitial {
    id: string;
    name: string;
    address: string | null;
    address2: string | null;
    city: string | null;
    state: string | null;
    zip: string | null;
    country: string | null;
    phone: string | null;
    fax: string | null;
    email: string | null;
    contact: string | null;
    url: string | null;
    notes: string | null;
    image_url: string | null;
}

interface Props {
    initial?: SupplierInitial;
    countryOptions: Option[];
    submitUrl: string;
    method: 'post' | 'put';
}

const TEXT_KEYS = ['name', 'address', 'address2', 'city', 'state', 'zip', 'country', 'phone', 'fax', 'email', 'contact', 'url', 'notes'] as const;
type TextKey = (typeof TEXT_KEYS)[number];

export function SupplierForm({ initial, countryOptions, submitUrl, method }: Props) {
    const form = useForm({
        ...(Object.fromEntries(TEXT_KEYS.map((key) => [key, initial?.[key] ?? ''])) as Record<TextKey, string>),
        image: null as File | null,
        remove_image: false,
    });

    const text = (key: TextKey, label: string, extra: { required?: boolean; autoFocus?: boolean; autoComplete?: string; placeholder?: string } = {}) => (
        <TextField id={key} label={label} {...extra}
            value={form.data[key]} onChange={(v) => form.setData(key, v)}
            error={form.errors[key]} />
    );

    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        // Always POST with forceFormData: Inertia cannot send a file over PUT,
        // so an update is method-spoofed. The boolean goes out as '1'/'0' so the
        // server's `boolean` rule matches whatever FormData serialisation does.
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
                    {text('name', t('common.name'), { required: true, autoFocus: true })}
                    {text('url', t('common.website'), { placeholder: 'https://' })}
                    <FileField id="image" label={t('common.image')}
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
                <FormCardHeader title={t('common.address')} />
                <FormCardContent className="md:grid-cols-2">
                    {text('address', t('common.address'), { autoComplete: 'address-line1' })}
                    {text('address2', t('form.address_2'), { autoComplete: 'address-line2' })}
                    {text('zip', t('common.zip'), { autoComplete: 'postal-code' })}
                    {text('city', t('common.city'), { autoComplete: 'address-level2' })}
                    {text('state', t('common.state'), { autoComplete: 'address-level1' })}
                    <ComboboxField id="country" label={t('common.country')} nullable options={countryOptions}
                        value={form.data.country} onChange={(v) => form.setData('country', v)}
                        error={form.errors.country} />
                </FormCardContent>
            </FormCard>

            <FormCard>
                <FormCardHeader title={t('form.contact')} />
                <FormCardContent className="md:grid-cols-2">
                    {text('contact', t('form.contact_person'))}
                    {text('email', t('form.email'), { autoComplete: 'email' })}
                    {text('phone', t('common.phone'), { autoComplete: 'tel' })}
                    {text('fax', t('common.fax'))}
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

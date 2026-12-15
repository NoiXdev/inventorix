import { router, useForm } from '@inertiajs/react';
import { t } from '@/lib/i18n';
import { Button } from '@noix-dev/brix-react';
import { SwitchField } from '@/components/form/switch-field';
import { TagsInput } from '@/components/form/tags-input';

interface Props { values: { enabled: boolean; recipients: string[]; lead_days: string[] } }

export function WarrantyTab({ values }: Props) {
    const form = useForm({
        enabled: Boolean(values.enabled),
        recipients: values.recipients ?? [],
        lead_days: values.lead_days ?? [],
    });
    const submit = (e: React.FormEvent) => { e.preventDefault(); form.put('/app/settings/warranty', { preserveScroll: true }); };
    const test = () => router.post('/app/settings/warranty/test', { ...form.data }, { preserveScroll: true });

    return (
        <form onSubmit={submit} className="max-w-xl space-y-4">
            <SwitchField id="enabled" label={t('settings.warranty.field.enabled')} checked={form.data.enabled} onChange={(v) => form.setData('enabled', v)} />
            <TagsInput id="recipients" label={t('settings.warranty.field.recipients')} value={form.data.recipients} onChange={(v) => form.setData('recipients', v)} error={form.errors.recipients} />
            <TagsInput id="lead_days" label={t('settings.warranty.field.lead_days')} value={form.data.lead_days} onChange={(v) => form.setData('lead_days', v)} error={form.errors.lead_days} />
            <div className="flex gap-2">
                <Button type="submit" loading={form.processing}>{t('common.save')}</Button>
                <Button type="button" variant="outline" onClick={test}>{t('settings.warranty.test.action')}</Button>
            </div>
        </form>
    );
}

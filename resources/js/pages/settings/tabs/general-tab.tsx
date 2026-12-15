import { useForm } from '@inertiajs/react';
import { Button } from '@noix-dev/brix-react';
import { t } from '@/lib/i18n';
import { SelectField } from '@/components/form/select-field';
import { TextField } from '@/components/form/text-field';
import { TextareaField } from '@/components/form/textarea-field';

interface Props { values: { app_name: string; default_eula?: string; default_locale?: string } }

export function GeneralTab({ values }: Props) {
    const form = useForm({ app_name: values.app_name ?? '', default_eula: values.default_eula ?? '', default_locale: values.default_locale ?? 'de' });
    const submit = (e: React.FormEvent) => { e.preventDefault(); form.put('/app/settings/general', { preserveScroll: true }); };

    return (
        <form onSubmit={submit} className="max-w-xl space-y-4">
            <TextField id="app_name" label={t('settings.general.field.app_name')} value={form.data.app_name} onChange={(v) => form.setData('app_name', v)} error={form.errors.app_name} required />
            <SelectField id="default_locale" label={t('settings.general.field.default_locale')} hint={t('settings.general.field.default_locale_help')}
                value={form.data.default_locale} onChange={(v) => form.setData('default_locale', v)} error={form.errors.default_locale} required
                options={(['de', 'en'] as const).map((l) => ({ value: l, label: t(`common.language.${l}`) }))} />
            <div>
                <TextareaField id="default_eula" label={t('settings.general.field.default_eula')} rows={10}
                    value={form.data.default_eula} onChange={(v) => form.setData('default_eula', v)} error={form.errors.default_eula} />
                <p className="mt-1 text-xs text-muted-foreground">{t('settings.general.field.default_eula_help')}</p>
            </div>
            <Button type="submit" loading={form.processing}>{t('common.save')}</Button>
        </form>
    );
}

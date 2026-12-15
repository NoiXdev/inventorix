import { useForm } from '@inertiajs/react';
import { t } from '@/lib/i18n';
import { Button } from '@noix-dev/brix-react';
import { TextField } from '@/components/form/text-field';
import { TextareaField } from '@/components/form/textarea-field';
import { SelectField } from '@/components/form/select-field';
import { SwitchField } from '@/components/form/switch-field';
import { FormCard, FormCardContent, FormCardHeader } from '@/components/form/form-card';

export type Option = { value: string; label: string };

export interface CustomFieldOptions {
    elementOptions: Option[];
    formatOptions: Option[];
    textOnlyFormats: string[];
}

export interface CustomFieldInitial {
    id: string;
    name: string;
    db_column: string | null;
    element: string;
    format: string;
    custom_regex: string | null;
    field_values: string | null;
    help_text: string | null;
    field_encrypted: boolean;
    show_in_email: boolean;
    show_in_requestable_list: boolean;
    is_unique: boolean;
    display_in_user_view: boolean;
    auto_add_to_fieldsets: boolean;
    show_in_listview: boolean;
    display_checkin: boolean;
    display_audit: boolean;
}

type Flag = 'field_encrypted' | 'show_in_email' | 'show_in_requestable_list' | 'is_unique' | 'display_in_user_view'
    | 'auto_add_to_fieldsets' | 'show_in_listview' | 'display_checkin' | 'display_audit';

const CHOICE_ELEMENTS = ['select', 'radio', 'checkbox'];

const behaviour = (): [Flag, string, string][] => [
    ['is_unique', t('custom_fields.unique'), t('custom_fields.unique_description')],
    ['field_encrypted', t('assets.encrypted'), t('custom_fields.encrypted_description')],
    ['auto_add_to_fieldsets', t('custom_fields.auto_add'), t('custom_fields.auto_add_description')],
];

const display = (): [Flag, string, string][] => [
    ['show_in_listview', t('custom_fields.show_in_listview'), t('custom_fields.show_in_listview_description')],
    ['show_in_email', t('custom_fields.show_in_email'), t('custom_fields.show_in_email_description')],
    ['show_in_requestable_list', t('custom_fields.show_in_requestable'), t('custom_fields.show_in_requestable_description')],
    ['display_in_user_view', t('custom_fields.show_to_users'), t('custom_fields.show_to_users_description')],
    ['display_checkin', t('custom_fields.show_on_checkin'), t('custom_fields.show_on_checkin_description')],
    ['display_audit', t('custom_fields.show_on_audit'), t('custom_fields.show_on_audit_description')],
];

interface Props extends CustomFieldOptions { initial?: CustomFieldInitial; submitUrl: string; method: 'post' | 'put'; }

export function CustomFieldForm({ initial, elementOptions, formatOptions, textOnlyFormats, submitUrl, method }: Props) {
    const form = useForm({
        name: initial?.name ?? '',
        element: initial?.element ?? 'text',
        format: initial?.format ?? 'ANY',
        custom_regex: initial?.custom_regex ?? '',
        field_values: initial?.field_values ?? '',
        help_text: initial?.help_text ?? '',
        field_encrypted: initial?.field_encrypted ?? false,
        show_in_email: initial?.show_in_email ?? false,
        show_in_requestable_list: initial?.show_in_requestable_list ?? false,
        is_unique: initial?.is_unique ?? false,
        display_in_user_view: initial?.display_in_user_view ?? false,
        auto_add_to_fieldsets: initial?.auto_add_to_fieldsets ?? false,
        show_in_listview: initial?.show_in_listview ?? false,
        display_checkin: initial?.display_checkin ?? false,
        display_audit: initial?.display_audit ?? false,
    });
    const isText = form.data.element === 'text';
    const hasChoices = CHOICE_ELEMENTS.includes(form.data.element);
    const formats = isText ? formatOptions : formatOptions.filter((o) => !textOnlyFormats.includes(o.value));

    // Leaving the text element drops a text-only format the server would reject.
    const setElement = (element: string) => form.setData((d) => ({
        ...d, element, format: element !== 'text' && textOnlyFormats.includes(d.format) ? 'ANY' : d.format,
    }));

    const submit = (e: React.FormEvent) => { e.preventDefault(); form.submit(method, submitUrl); };
    const flagSwitch = ([key, label, description]: [Flag, string, string]) => (
        <SwitchField key={key} id={key} label={label} description={description}
            checked={form.data[key]} onChange={(v) => form.setData(key, v)} error={form.errors[key]} />
    );

    return (
        <form onSubmit={submit} className="space-y-6">
            <FormCard>
                <FormCardHeader title={t('common.general')} />
                <FormCardContent className="md:grid-cols-2">
                    <div className="space-y-2">
                        <TextField id="name" label={t('common.name')} required autoFocus
                            value={form.data.name} onChange={(v) => form.setData('name', v)} error={form.errors.name} />
                        {initial?.db_column && (
                            <p className="text-sm text-muted-foreground">
                                {t('custom_fields.stored_in')} <code className="font-mono">{initial.db_column}</code>{t('custom_fields.stored_in_after')}
                            </p>
                        )}
                    </div>
                    <SelectField id="element" label={t('custom_fields.element')} required options={elementOptions}
                        value={form.data.element} onChange={setElement} error={form.errors.element} />
                    <SelectField id="format" label={t('custom_fields.format')} required options={formats}
                        value={form.data.format} onChange={(v) => form.setData('format', v)} error={form.errors.format} />
                    {form.data.format === 'CUSTOM REGEX' && (
                        <TextField id="custom_regex" label={t('custom_fields.regex')} required placeholder="/^[A-Z]{3}-\d+$/"
                            value={form.data.custom_regex} onChange={(v) => form.setData('custom_regex', v)} error={form.errors.custom_regex} />
                    )}
                    {hasChoices && (
                        <div className="md:col-span-2">
                            <TextareaField id="field_values" label={t('custom_fields.options')} required rows={5} placeholder={t('custom_fields.options_placeholder')}
                                value={form.data.field_values} onChange={(v) => form.setData('field_values', v)} error={form.errors.field_values} />
                        </div>
                    )}
                    <div className="md:col-span-2">
                        <TextareaField id="help_text" label={t('custom_fields.help_text')} rows={3}
                            value={form.data.help_text} onChange={(v) => form.setData('help_text', v)} error={form.errors.help_text} />
                    </div>
                </FormCardContent>
            </FormCard>

            <FormCard>
                <FormCardHeader title={t('custom_fields.behaviour')} />
                <FormCardContent className="md:grid-cols-2">{behaviour().map(flagSwitch)}</FormCardContent>
            </FormCard>

            <FormCard>
                <FormCardHeader title={t('custom_fields.display')} description={t('custom_fields.display_description')} />
                <FormCardContent className="md:grid-cols-2">{display().map(flagSwitch)}</FormCardContent>
            </FormCard>

            <div className="flex gap-2">
                <Button type="submit" loading={form.processing}>{t('common.save')}</Button>
                <Button type="button" variant="ghost" onClick={() => history.back()}>{t('common.cancel')}</Button>
            </div>
        </form>
    );
}

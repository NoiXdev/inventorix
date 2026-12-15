import { FormField, TagInput } from '@noix-dev/brix-react';
import { t } from '@/lib/i18n';

interface Props { id: string; label: string; value: string[]; onChange: (v: string[]) => void; error?: string; }

export function TagsInput({ id, label, value, onChange, error }: Props) {
    return (
        <FormField id={id} label={label} error={error}>
            {(field) => (
                <TagInput {...field.attrs} value={value} onValueChange={onChange} caseSensitive
                    placeholder={t('form.tag_placeholder')} />
            )}
        </FormField>
    );
}

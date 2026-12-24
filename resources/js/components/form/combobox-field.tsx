import { FormField, SearchSelect } from '@noix-dev/brix-react';
import { selectPlaceholder } from '@/lib/i18n';

interface Option { value: string; label: string }

interface Props {
    id: string;
    label: string;
    value: string;
    onChange: (v: string) => void;
    options: Option[];
    error?: string;
    required?: boolean;
    placeholder?: string;
    nullable?: boolean;
    hint?: string;
}

export function ComboboxField({ id, label, value, onChange, options, error, required, placeholder, nullable, hint }: Props) {
    return (
        <FormField id={id} label={label} error={error} required={required} hint={hint}>
            {(field) => (
                <SearchSelect
                    {...field.attrs}
                    className="min-w-0"
                    options={options}
                    value={value === '' ? null : value}
                    onValueChange={(v) => onChange(v === null ? '' : String(v))}
                    placeholder={placeholder ?? selectPlaceholder(label)}
                    clearable={!!nullable}
                />
            )}
        </FormField>
    );
}

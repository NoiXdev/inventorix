import { FormField, SearchSelect } from '@noix-dev/brix-react';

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
}

export function ComboboxField({ id, label, value, onChange, options, error, required, placeholder, nullable }: Props) {
    return (
        <FormField id={id} label={label} error={error} required={required}>
            {(field) => (
                <SearchSelect
                    {...field.attrs}
                    options={options}
                    value={value === '' ? null : value}
                    onValueChange={(v) => onChange(v === null ? '' : String(v))}
                    placeholder={placeholder ?? `Select ${label.toLowerCase()}…`}
                    clearable={!!nullable}
                />
            )}
        </FormField>
    );
}

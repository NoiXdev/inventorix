import { FormField, Input } from '@noix-dev/brix-react';

interface Props {
    id: string;
    label: string;
    value: string;
    onChange: (v: string) => void;
    error?: string;
    required?: boolean;
    autoFocus?: boolean;
    autoComplete?: string;
    placeholder?: string;
}

export function TextField({ id, label, value, onChange, error, required, autoFocus, autoComplete, placeholder }: Props) {
    return (
        <FormField id={id} label={label} error={error} required={required}>
            {(field) => (
                <Input {...field.attrs} value={value} onValueChange={onChange} autoFocus={autoFocus}
                    autoComplete={autoComplete} placeholder={placeholder} />
            )}
        </FormField>
    );
}

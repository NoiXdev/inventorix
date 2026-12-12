import { FormField, Input } from '@noix-dev/brix-react';
import { autofillProps } from '@/lib/autofill';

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
    hint?: string;
}

export function TextField({ id, label, value, onChange, error, required, autoFocus, autoComplete, placeholder, hint }: Props) {
    return (
        <FormField id={id} label={label} error={error} required={required} hint={hint}>
            {(field) => (
                <Input {...field.attrs} value={value} onValueChange={onChange} autoFocus={autoFocus}
                    {...autofillProps(autoComplete)} placeholder={placeholder} />
            )}
        </FormField>
    );
}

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
}

export function PasswordField({ id, label, value, onChange, error, required, autoFocus, autoComplete }: Props) {
    return (
        <FormField id={id} label={label} error={error} required={required}>
            {(field) => (
                <Input {...field.attrs} type="password" value={value} onValueChange={onChange}
                    autoFocus={autoFocus} {...autofillProps(autoComplete)} />
            )}
        </FormField>
    );
}

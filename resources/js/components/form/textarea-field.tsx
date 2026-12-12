import { FormField, Textarea } from '@noix-dev/brix-react';

interface Props {
    id: string;
    label: string;
    value: string;
    onChange: (v: string) => void;
    error?: string;
    required?: boolean;
    autoFocus?: boolean;
    rows?: number;
    placeholder?: string;
    hint?: string;
}

export function TextareaField({ id, label, value, onChange, error, required, autoFocus, rows = 4, placeholder, hint }: Props) {
    return (
        <FormField id={id} label={label} error={error} required={required} hint={hint}>
            {(field) => (
                <Textarea {...field.attrs} value={value} onValueChange={onChange} rows={rows}
                    placeholder={placeholder} autoFocus={autoFocus} />
            )}
        </FormField>
    );
}

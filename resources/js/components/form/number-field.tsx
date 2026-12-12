import { FormField, Input } from '@noix-dev/brix-react';

interface Props { id: string; label: string; value: string; onChange: (v: string) => void; error?: string; required?: boolean; step?: string; min?: string; max?: string; }

export function NumberField({ id, label, value, onChange, error, required, step = '0.01', min, max }: Props) {
    return (
        <FormField id={id} label={label} error={error} required={required}>
            {(field) => (
                <Input {...field.attrs} type="number" step={step} min={min} max={max} value={value} onValueChange={onChange} />
            )}
        </FormField>
    );
}

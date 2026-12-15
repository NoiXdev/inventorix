import {
    FormField, Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@noix-dev/brix-react';
import { t } from '@/lib/i18n';

interface Props {
    id: string;
    label: string;
    value: string;
    onChange: (v: string) => void;
    options: { value: string; label: string }[];
    error?: string;
    required?: boolean;
    placeholder?: string;
    nullable?: boolean;
    hint?: string;
}

// Radix reserves '' for "nothing chosen", so the clear row carries a sentinel value.
const NONE = '__none__';

export function SelectField({ id, label, value, onChange, options, error, required, placeholder, nullable, hint }: Props) {
    return (
        <FormField id={id} label={label} error={error} required={required} hint={hint}>
            {(field) => (
                <Select value={value} onValueChange={(v) => onChange(v === NONE ? '' : v)}>
                    <SelectTrigger {...field.attrs} className="w-full">
                        <SelectValue placeholder={placeholder ?? t('common.select', { label: label.toLowerCase() })} />
                    </SelectTrigger>
                    <SelectContent>
                        {nullable && <SelectItem value={NONE}>—</SelectItem>}
                        {options.filter((o) => o.value !== '').map((o) => (
                            <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            )}
        </FormField>
    );
}

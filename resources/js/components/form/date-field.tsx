import { FormField } from '@noix-dev/brix-react';
import { DatePicker } from '@noix-dev/brix-react/date-picker';
import { datePickerFormat } from '@/lib/format';
import { currentLocale, intlTag } from '@/lib/i18n';

interface Props { id: string; label: string; value: string; onChange: (v: string) => void; error?: string; required?: boolean; hint?: string; }

/** `value` stays a `YYYY-MM-DD` string (empty for none); the field shows and takes the locale's date format (datePickerFormat). */
export function DateField({ id, label, value, onChange, error, required, hint }: Props) {
    return (
        <FormField id={id} label={label} error={error} required={required} hint={hint}>
            {(field) => (
                <DatePicker {...field.attrs} locale={intlTag(currentLocale())} format={datePickerFormat()} value={value} onValueChange={onChange} />
            )}
        </FormField>
    );
}

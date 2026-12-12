import { FormField, MultiSelect } from '@noix-dev/brix-react';

interface Option { value: string; label: string }
interface Props { id: string; label: string; options: Option[]; value: string[]; onChange: (v: string[]) => void }

export function MultiSelectField({ id, label, options, value, onChange }: Props) {
    return (
        <FormField id={id} label={label}>
            {(field) => <MultiSelect {...field.attrs} options={options} value={value} onValueChange={onChange} />}
        </FormField>
    );
}

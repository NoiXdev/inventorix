import { FormField, SwitchField as BrixSwitchField } from '@noix-dev/brix-react';

interface Props {
    id: string;
    label: string;
    checked: boolean;
    onChange: (v: boolean) => void;
    error?: string;
    description?: string;
}

export function SwitchField({ id, label, checked, onChange, error, description }: Props) {
    return (
        <FormField id={id} error={error}>
            {(field) => (
                <BrixSwitchField {...field.attrs} side="start" label={label} description={description}
                    value={checked} onValueChange={onChange} />
            )}
        </FormField>
    );
}

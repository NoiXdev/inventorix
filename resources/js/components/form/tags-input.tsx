import { FormField, TagInput } from '@noix-dev/brix-react';

interface Props { id: string; label: string; value: string[]; onChange: (v: string[]) => void; error?: string; }

export function TagsInput({ id, label, value, onChange, error }: Props) {
    return (
        <FormField id={id} label={label} error={error}>
            {(field) => (
                <TagInput {...field.attrs} value={value} onValueChange={onChange} caseSensitive
                    placeholder="Add a tag and press Enter" />
            )}
        </FormField>
    );
}

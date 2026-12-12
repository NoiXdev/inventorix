import { Checkbox, FormField, RadioGroup } from '@noix-dev/brix-react';
import { DateTimePicker } from '@noix-dev/brix-react/date-time-picker';
import { TextField } from './text-field';
import { TextareaField } from './textarea-field';
import { SelectField } from './select-field';
import { DateField } from './date-field';

/** A custom field as the asset form receives it (AssetCustomFields::definition). */
export interface CustomFieldDefinition {
    db_column: string;
    name: string;
    element: string;
    format: string;
    help_text: string | null;
    required: boolean;
    options: string[];
}

export type CustomFieldValue = string | string[] | null;

interface Props {
    field: CustomFieldDefinition;
    value: CustomFieldValue;
    onChange: (value: CustomFieldValue) => void;
    error?: string;
}

// The server stores datetimes as `Y-m-d H:i:s`; the picker's wall model speaks `Y-m-d\TH:i`.
const toWall = (v: string) => (v ? v.replace(' ', 'T').slice(0, 16) : '');
const fromWall = (v: string | null) => (v ? `${v.replace('T', ' ')}:00` : '');

export function CustomFieldInput({ field, value, onChange, error }: Props) {
    const id = `custom_${field.db_column}`;
    const text = typeof value === 'string' ? value : '';
    const hint = field.help_text ?? undefined;

    switch (field.element) {
        case 'textarea':
        case 'markdown_text':
            return (
                <div className="grid gap-1.5 md:col-span-2">
                    <TextareaField id={id} label={field.name} required={field.required} value={text} onChange={onChange} error={error} />
                    {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
                </div>
            );
        case 'select':
            return (
                <div className="grid gap-1.5">
                    <SelectField id={id} label={field.name} required={field.required} nullable={!field.required}
                        options={field.options.map((o) => ({ value: o, label: o }))} value={text} onChange={onChange} error={error} />
                    {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
                </div>
            );
        case 'date_picker':
            return (
                <div className="grid gap-1.5">
                    <DateField id={id} label={field.name} required={field.required} value={text} onChange={onChange} error={error} />
                    {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
                </div>
            );
        case 'datetime_picker':
            return (
                <FormField id={id} label={field.name} required={field.required} hint={hint} error={error}>
                    {(f) => (
                        <DateTimePicker {...f.attrs} model="wall" locale="en" format="DD.MM.YYYY"
                            value={toWall(text)} onValueChange={(v) => onChange(fromWall(v))} />
                    )}
                </FormField>
            );
        case 'radio':
            return (
                <FormField id={id} label={field.name} required={field.required} hint={hint} error={error}>
                    {(f) => (
                        <RadioGroup {...f.attrs} orientation="horizontal" value={text} onValueChange={onChange}
                            options={field.options.map((o) => ({ value: o, label: o }))} />
                    )}
                </FormField>
            );
        case 'checkbox': {
            const selected = Array.isArray(value) ? value : [];
            return (
                <FormField id={id} label={field.name} required={field.required} hint={hint} error={error}>
                    {(f) => (
                        <div role="group" {...f.attrs} className="flex flex-wrap gap-4">
                            {field.options.map((o) => (
                                <label key={o} className="flex items-center gap-2 text-sm">
                                    <Checkbox value={selected.includes(o)}
                                        onValueChange={(on) => onChange(on ? [...selected, o] : selected.filter((s) => s !== o))} />
                                    {o}
                                </label>
                            ))}
                        </div>
                    )}
                </FormField>
            );
        }
        default:
            return (
                <div className="grid gap-1.5">
                    <TextField id={id} label={field.name} required={field.required} value={text} onChange={onChange} error={error} />
                    {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
                </div>
            );
    }
}

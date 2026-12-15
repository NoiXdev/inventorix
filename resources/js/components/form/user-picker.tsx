import { useState, type FormEvent } from 'react';
import axios from 'axios';
import { Plus } from 'lucide-react';
import { Button, Dialog, FormField, SearchSelect } from '@noix-dev/brix-react';
import { TextField } from './text-field';
import { FormError } from './form-error';
import { t } from '@/lib/i18n';

interface Option { value: string; label: string }
interface Props {
    id: string;
    label: string;
    value: string;
    onChange: (v: string) => void;
    options: Option[];
    error?: string;
    createUrl: string;
}

function splitName(query: string): { firstname: string; lastname: string } {
    const trimmed = query.trim();
    const idx = trimmed.indexOf(' ');
    if (idx === -1) return { firstname: trimmed, lastname: '' };
    return { firstname: trimmed.slice(0, idx), lastname: trimmed.slice(idx + 1).trim() };
}

export function UserPicker({ id, label, value, onChange, options, error, createUrl }: Props) {
    const [items, setItems] = useState<Option[]>(options);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [firstname, setFirstname] = useState('');
    const [lastname, setLastname] = useState('');
    const [email, setEmail] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [formError, setFormError] = useState('');
    const [saving, setSaving] = useState(false);

    const startCreate = (query: string) => {
        const { firstname: f, lastname: l } = splitName(query);
        setFirstname(f);
        setLastname(l);
        setEmail('');
        setErrors({});
        setFormError('');
        setDialogOpen(true);
    };

    const submit = async (e: FormEvent<HTMLFormElement>) => {
        // The dialog is portaled, but React still bubbles its submit into an outer page form.
        e.preventDefault();
        e.stopPropagation();
        setSaving(true);
        setErrors({});
        setFormError('');
        try {
            const { data } = await axios.post(
                createUrl,
                { firstname, lastname, email },
                { headers: { Accept: 'application/json' } },
            );
            const option = { value: data.id as string, label: data.name as string };
            setItems((prev) => [...prev, option]);
            onChange(option.value);
            setDialogOpen(false);
        } catch (e: unknown) {
            if (axios.isAxiosError(e) && e.response?.status === 422 && e.response.data?.errors) {
                const mapped: Record<string, string> = {};
                for (const [k, msgs] of Object.entries(e.response.data.errors as Record<string, string[]>)) mapped[k] = msgs[0];
                setErrors(mapped);
            } else {
                setFormError(t('form.create_user_failed'));
            }
        } finally {
            setSaving(false);
        }
    };

    return (
        <>
            <FormField id={id} label={label} error={error}>
                {(field) => (
                    <div className="flex items-center gap-1.5">
                        <SearchSelect
                            {...field.attrs}
                            className="min-w-0 flex-1"
                            options={items}
                            value={value === '' ? null : value}
                            onValueChange={(v) => onChange(v === null ? '' : String(v))}
                            placeholder={t('common.select', { label: label.toLowerCase() })}
                            creatable
                            onCreate={startCreate}
                        />
                        <Button type="button" variant="outline" size="icon" aria-label={t('form.create_user')} tooltip
                            onClick={() => startCreate('')}>
                            <Plus />
                        </Button>
                    </div>
                )}
            </FormField>

            <Dialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                title={t('form.create_user')}
            >
                <form onSubmit={submit} className="space-y-4">
                    <FormError message={formError} />
                    <TextField id="pp-firstname" label={t('form.firstname')} required autoFocus
                        value={firstname} onChange={setFirstname} error={errors.firstname} />
                    <TextField id="pp-lastname" label={t('form.lastname')} required
                        value={lastname} onChange={setLastname} error={errors.lastname} />
                    <TextField id="pp-email" label={t('form.email')}
                        value={email} onChange={setEmail} error={errors.email} />
                    <div className="flex justify-end gap-2 pt-2">
                        <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)} disabled={saving}>{t('common.cancel')}</Button>
                        <Button type="submit" loading={saving}>{t('common.create')}</Button>
                    </div>
                </form>
            </Dialog>
        </>
    );
}

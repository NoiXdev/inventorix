import { Head, useForm } from '@inertiajs/react';
import { Button } from '@noix-dev/brix-react';
import { AuthFrame } from '@/components/auth/auth-frame';
import { PasswordField } from '@/components/form/password-field';
import { FormError } from '@/components/form/form-error';
import { t } from '@/lib/i18n';

interface Props { token: string; email: string; }

export default function ResetPassword({ token, email }: Props) {
    const form = useForm({ token, email, password: '', password_confirmation: '' });
    // The email is set in bold, so the sentence is split around a marker the translation carries through.
    const [before, after = ''] = t('auth.reset.description', { email: '\u0000' }).split('\u0000');
    const submit = (e: React.FormEvent) => { e.preventDefault(); form.post('/app/reset-password'); };
    return (
        <AuthFrame title={t('auth.reset.title')} description={<>{before}<strong>{email}</strong>{after}</>}>
            <Head title={t('auth.reset.title')} />
            <form onSubmit={submit} className="grid gap-6">
                <div className="grid gap-4">
                    <FormError message={form.errors.email} />
                    <PasswordField id="password" label={t('auth.reset.password')} required autoFocus autoComplete="new-password"
                        value={form.data.password} onChange={(v) => form.setData('password', v)} error={form.errors.password} />
                    <PasswordField id="password_confirmation" label={t('auth.reset.confirm')} autoComplete="new-password"
                        value={form.data.password_confirmation} onChange={(v) => form.setData('password_confirmation', v)}
                        error={form.errors.password_confirmation} />
                </div>
                <Button type="submit" className="w-full" loading={form.processing}>{t('auth.reset.submit')}</Button>
            </form>
        </AuthFrame>
    );
}

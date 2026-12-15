import { Head, useForm } from '@inertiajs/react';
import { Button } from '@noix-dev/brix-react';
import { AuthFrame } from '@/components/auth/auth-frame';
import { PasswordField } from '@/components/form/password-field';
import { FormError } from '@/components/form/form-error';

interface Props { token: string; email: string; }

export default function ResetPassword({ token, email }: Props) {
    const form = useForm({ token, email, password: '', password_confirmation: '' });
    const submit = (e: React.FormEvent) => { e.preventDefault(); form.post('/app/reset-password'); };
    return (
        <AuthFrame title="Set your password" description={<>Setting the password for <strong>{email}</strong>.</>}>
            <Head title="Set your password" />
            <form onSubmit={submit} className="grid gap-6">
                <div className="grid gap-4">
                    <FormError message={form.errors.email} />
                    <PasswordField id="password" label="New password" required autoFocus autoComplete="new-password"
                        value={form.data.password} onChange={(v) => form.setData('password', v)} error={form.errors.password} />
                    <PasswordField id="password_confirmation" label="Confirm password" autoComplete="new-password"
                        value={form.data.password_confirmation} onChange={(v) => form.setData('password_confirmation', v)}
                        error={form.errors.password_confirmation} />
                </div>
                <Button type="submit" className="w-full" loading={form.processing}>Set password</Button>
            </form>
        </AuthFrame>
    );
}

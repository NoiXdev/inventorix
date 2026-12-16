import { Head, useForm, usePage } from '@inertiajs/react';
import { Button, Callout, Checkbox, Label } from '@noix-dev/brix-react';
import { AuthFrame } from '@/components/auth/auth-frame';
import { TextField } from '@/components/form/text-field';
import { PasswordField } from '@/components/form/password-field';
import type { PageProps } from '@/types';
import { t } from '@/lib/i18n';

export default function Login({ entraEnabled }: { entraEnabled: boolean }) {
    const form = useForm({ email: '', password: '', remember: false });
    const flashError = usePage<PageProps>().props.flash?.error;

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/app/login');
    };

    return (
        <AuthFrame title={t('auth.login.title')} description={t('auth.login.description')}>
            <Head title={t('auth.login.title')} />
            {flashError && <Callout role="alert" tone="danger">{flashError}</Callout>}
            <form onSubmit={submit} className="grid gap-6">
                <div className="grid gap-4">
                    <TextField id="email" label={t('auth.login.email')} value={form.data.email} autoComplete="username"
                        onChange={(v) => form.setData('email', v)} error={form.errors.email} autoFocus required />
                    <PasswordField id="password" label={t('auth.login.password')} value={form.data.password} autoComplete="current-password"
                        onChange={(v) => form.setData('password', v)} error={form.errors.password} />
                    <div className="flex items-center gap-2">
                        <Checkbox id="remember" value={form.data.remember} onValueChange={(c) => form.setData('remember', c)} />
                        <Label htmlFor="remember">{t('auth.login.remember')}</Label>
                    </div>
                </div>
                <Button type="submit" className="w-full" loading={form.processing}>{t('auth.login.title')}</Button>
            </form>
            {entraEnabled && (
                <>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="h-px flex-1 bg-border" />{t('auth.login.or')}<span className="h-px flex-1 bg-border" />
                    </div>
                    <Button asChild variant="outline" className="w-full">
                        <a href="/auth/microsoft/redirect">{t('auth.login.microsoft')}</a>
                    </Button>
                </>
            )}
        </AuthFrame>
    );
}

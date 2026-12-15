import { Head, useForm, usePage } from '@inertiajs/react';
import { Button, Callout } from '@noix-dev/brix-react';
import { AuthFrame } from '@/components/auth/auth-frame';
import { TextField } from '@/components/form/text-field';
import { PasswordField } from '@/components/form/password-field';
import type { PageProps } from '@/types';

export default function Login({ entraEnabled }: { entraEnabled: boolean }) {
    const form = useForm({ email: '', password: '', remember: false });
    const flashError = usePage<PageProps>().props.flash?.error;

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/app/login');
    };

    return (
        <AuthFrame title="Sign in" description="Welcome back. Enter your details to continue.">
            <Head title="Sign in" />
            {flashError && <Callout role="alert" tone="danger">{flashError}</Callout>}
            <form onSubmit={submit} className="grid gap-6">
                <div className="grid gap-4">
                    <TextField id="email" label="Email" value={form.data.email} autoComplete="username"
                        onChange={(v) => form.setData('email', v)} error={form.errors.email} autoFocus required />
                    <PasswordField id="password" label="Password" value={form.data.password} autoComplete="current-password"
                        onChange={(v) => form.setData('password', v)} error={form.errors.password} />
                </div>
                <Button type="submit" className="w-full" loading={form.processing}>Sign in</Button>
            </form>
            {entraEnabled && (
                <>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" />
                    </div>
                    <Button asChild variant="outline" className="w-full">
                        <a href="/auth/microsoft/redirect">Sign in with Microsoft</a>
                    </Button>
                </>
            )}
        </AuthFrame>
    );
}

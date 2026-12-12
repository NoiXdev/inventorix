import { Head, useForm, usePage } from '@inertiajs/react';
import { Button, Callout, Card, CardContent, CardHeader, CardTitle } from '@noix-dev/brix-react';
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
        <div className="flex min-h-screen items-center justify-center bg-background p-4">
            <Head title="Sign in" />
            <Card className="w-full max-w-sm">
                <CardHeader><CardTitle as="h1">Sign in to Inventorix</CardTitle></CardHeader>
                <CardContent className="space-y-6">
                    {flashError && <Callout role="alert" tone="danger">{flashError}</Callout>}
                    <form onSubmit={submit} className="space-y-4">
                        <TextField id="email" label="Email" value={form.data.email} autoComplete="username"
                            onChange={(v) => form.setData('email', v)} error={form.errors.email} autoFocus required />
                        <PasswordField id="password" label="Password" value={form.data.password} autoComplete="current-password"
                            onChange={(v) => form.setData('password', v)} error={form.errors.password} />
                        <Button type="submit" className="w-full" loading={form.processing}>Sign in</Button>
                    </form>
                    {entraEnabled && (
                        <Button asChild variant="outline" className="w-full">
                            <a href="/auth/microsoft/redirect">Sign in with Microsoft</a>
                        </Button>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

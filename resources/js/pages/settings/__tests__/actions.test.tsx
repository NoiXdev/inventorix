import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const router = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock('@inertiajs/react', () => ({
    usePage: () => ({ url: '/app/settings', props: {} }),
    Link: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a>,
    router,
    useForm: (initial: Record<string, unknown>) => {
        const data = { ...initial };
        return { data, setData: (k: string, v: unknown) => { data[k] = v; }, put: vi.fn(), post: vi.fn(), processing: false, errors: {} };
    },
}));
vi.mock('@/layouts/app-layout', () => ({ default: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));

import Settings from '../index';

const props = {
    options: { mailDrivers: [{ value: 'smtp', label: 'SMTP' }], mailSchemes: [] },
    settings: {
        general: { app_name: 'Inventorix' },
        mail: { default_mailer: 'smtp', from_address: 'a@b.de', from_name: 'Ops', smtp_host: 'h', smtp_port: 25, smtp_scheme: null, smtp_username: 'u' },
        storage: { key: null, region: null, bucket: null, endpoint: null, use_path_style_endpoint: false, url: null },
        warranty: { enabled: false, recipients: [], lead_days: [] },
        alerts: { enabled: true, recipients: [], audit_interval_months: 12, audit_warning_days: 14, checkin_warning_days: 7, license_warning_days: 30, offboarding_warning_days: 14 },
        auth: { multi_factor_enabled: false, multi_factor_force: false, multi_factor_recoverable: false, microsoft_enabled: false, microsoft_client_id: null, microsoft_redirect: null, microsoft_tenant: null },
    },
};

const openTab = (name: string) => {
    const tab = screen.getByRole('tab', { name });
    fireEvent.mouseDown(tab);
    fireEvent.click(tab);
    fireEvent.focus(tab);
};

describe('Settings actions', () => {
    beforeEach(() => router.post.mockClear());

    it('sends a test mail to the entered recipient from a dialog', async () => {
        render(<Settings {...(props as any)} />);
        openTab('Email settings');
        fireEvent.click(screen.getByRole('button', { name: 'Send test email' }));
        const dialog = await screen.findByRole('dialog', { name: 'Send test email' });
        fireEvent.change(within(dialog).getByLabelText('Send to'), { target: { value: 'me@example.test' } });
        fireEvent.click(within(dialog).getByRole('button', { name: 'Send test email' }));
        expect(router.post).toHaveBeenCalledWith('/app/settings/mail/test', expect.objectContaining({ email: 'me@example.test' }), expect.anything());
    });

    it('sends the test mail with Enter and shows its own busy state', async () => {
        render(<Settings {...(props as any)} />);
        openTab('Email settings');
        fireEvent.click(screen.getByRole('button', { name: 'Send test email' }));
        const dialog = await screen.findByRole('dialog', { name: 'Send test email' });
        const recipient = within(dialog).getByLabelText('Send to');
        fireEvent.change(recipient, { target: { value: 'me@example.test' } });
        fireEvent.submit(recipient.closest('form')!);
        expect(router.post).toHaveBeenCalledTimes(1);
        expect(router.post).toHaveBeenCalledWith('/app/settings/mail/test', expect.objectContaining({ email: 'me@example.test' }), expect.anything());
        // The send button is busy while the request runs, then the dialog closes.
        expect(within(dialog).getByRole('button', { name: /Send test email/ })).toHaveAttribute('aria-busy', 'true');
        act(() => { router.post.mock.calls[0][2].onSuccess(); router.post.mock.calls[0][2].onFinish(); });
        await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Send test email' })).not.toBeInTheDocument());
    });

    it('keeps the dialog open with the typed recipient on a validation error', async () => {
        render(<Settings {...(props as any)} />);
        openTab('Email settings');
        fireEvent.click(screen.getByRole('button', { name: 'Send test email' }));
        const dialog = await screen.findByRole('dialog', { name: 'Send test email' });
        const recipient = within(dialog).getByLabelText('Send to');
        fireEvent.change(recipient, { target: { value: 'nope' } });
        fireEvent.submit(recipient.closest('form')!);
        act(() => {
            router.post.mock.calls[0][2].onError({ email: 'The email must be valid.' });
            router.post.mock.calls[0][2].onFinish();
        });
        expect(screen.getByRole('dialog', { name: 'Send test email' })).toBeInTheDocument();
        expect(within(screen.getByRole('dialog', { name: 'Send test email' })).getByLabelText('Send to')).toHaveValue('nope');
        expect(screen.getByText('The email must be valid.')).toBeInTheDocument();
        expect(within(dialog).getByRole('button', { name: /Send test email/ })).not.toHaveAttribute('aria-busy', 'true');
    });

    it.each([
        ['Storage settings', 'Test connection', '/app/settings/storage/test'],
        ['Warranty notifications', 'Send test digest now', '/app/settings/warranty/test'],
        ['Audits & returns', 'Send overview now', '/app/settings/alerts/test'],
    ])('the %s tab posts its test action', (tab, button, url) => {
        render(<Settings {...(props as any)} />);
        openTab(tab);
        fireEvent.click(screen.getByRole('button', { name: button }));
        expect(router.post).toHaveBeenCalledWith(url, expect.any(Object), expect.anything());
    });

    it('shows the stored-secret hint on the auth tab', () => {
        render(<Settings {...(props as any)} />);
        openTab('Authentication');
        expect(screen.getByText('Leave empty to keep the stored value.')).toBeInTheDocument();
        expect(screen.getByLabelText('Client secret')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
    });
});

import { render, screen, fireEvent, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const put = vi.fn();
const post = vi.fn();
vi.mock('@inertiajs/react', () => ({
    usePage: () => ({ url: '/app/settings', props: {} }),
    Link: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a>,
    useForm: (initial: Record<string, unknown>) => {
        let data = { ...initial };
        return {
            data,
            setData: (k: string, v: unknown) => { data[k] = v; },
            put: (...a: unknown[]) => put(...a),
            post: (...a: unknown[]) => post(...a),
            processing: false,
            errors: {},
        };
    },
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

import Settings from '../index';

const props = {
    options: { mailDrivers: [{ value: 'smtp', label: 'SMTP' }, { value: 'log', label: 'Log' }], mailSchemes: [] },
    settings: {
        general: { app_name: 'Inventorix' },
        mail: { default_mailer: 'smtp', from_address: 'a@b.de', from_name: 'Ops', smtp_host: 'h', smtp_port: 25, smtp_scheme: null, smtp_username: 'u', ses_key: null, ses_region: null, postmark_message_stream_id: null, postal_domain: null },
        storage: { key: null, region: null, bucket: null, endpoint: null, use_path_style_endpoint: false, url: null },
        warranty: { enabled: false, recipients: [], lead_days: [] },
        alerts: { enabled: true, recipients: ['it@example.test'], audit_interval_months: 12, audit_warning_days: 14, checkin_warning_days: 7, license_warning_days: 30, offboarding_warning_days: 14 },
        auth: { multi_factor_enabled: false, multi_factor_force: false, multi_factor_recoverable: false, microsoft_enabled: false, microsoft_client_id: null, microsoft_redirect: null, microsoft_tenant: null },
    },
};

describe('Settings', () => {
    it('has one heading, with the Groups link in the header', () => {
        const { container } = render(<Settings {...(props as any)} />);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        const head = container.querySelector('[data-slot="page-head-root"]') as HTMLElement;
        expect(within(head).getByRole('link', { name: 'Groups' })).toHaveAttribute('href', '/app/groups');
    });

    it('draws the tabs inside the page card, without a form around them', () => {
        const { container } = render(<Settings {...(props as any)} />);
        const tablist = screen.getByRole('tablist');
        expect(tablist.closest('[data-slot="page-card"]')).not.toBeNull();
        expect(tablist.closest('form')).toBeNull();
        const panel = screen.getByRole('tabpanel');
        expect(panel.querySelectorAll('form')).toHaveLength(1);
        expect(container.querySelectorAll('[data-slot="page-card"]')).toHaveLength(1);
    });

    it('saves the general tab on its own', () => {
        put.mockClear();
        render(<Settings {...(props as any)} />);
        const panel = screen.getByRole('tabpanel');
        fireEvent.submit(panel.querySelector('form') as HTMLFormElement);
        expect(put).toHaveBeenCalledTimes(1);
        expect(put.mock.calls[0][0]).toBe('/app/settings/general');
    });

    it('renders the General tab with the app name', () => {
        render(<Settings {...(props as any)} />);
        expect(screen.getByDisplayValue('Inventorix')).toBeInTheDocument();
    });

    it('renders the Warranty tab controls', () => {
        render(<Settings {...(props as any)} />);
        const tab = screen.getByRole('tab', { name: 'Warranty notifications' });
        fireEvent.click(tab);
        fireEvent.focus(tab);
        expect(screen.getByLabelText(/notifications enabled/i)).toBeInTheDocument();
    });

    it('renders the Audits & returns tab with its values', () => {
        render(<Settings {...(props as any)} />);
        const tab = screen.getByRole('tab', { name: 'Audits & returns' });
        fireEvent.mouseDown(tab);
        fireEvent.click(tab);
        fireEvent.focus(tab);
        expect(screen.getByLabelText('Audit interval (months)')).toHaveValue(12);
        expect(screen.getByLabelText('Return counts as due soon (days before)')).toHaveValue(7);
        expect(screen.getByRole('button', { name: 'Send overview now' })).toBeInTheDocument();
    });
});

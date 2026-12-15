import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const put = vi.fn();
const post = vi.fn();
vi.mock('@inertiajs/react', () => ({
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
    default: ({ title, actions, children }: { title: string; actions?: React.ReactNode; children: React.ReactNode }) => <div><h1>{title}</h1>{actions}{children}</div>,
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
        render(<Settings {...(props as any)} />);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByRole('link', { name: 'Groups' })).toHaveAttribute('href', '/app/groups');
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

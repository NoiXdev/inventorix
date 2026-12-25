import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import de from '@/lang/de.json';
import en from '@/lang/en.json';
import { useDictionary } from '@/lib/i18n';

vi.mock('@inertiajs/react', () => ({
    usePage: () => ({ url: '/app/depreciations/create', props: { auth: { user: null, can: { import: true, 'users.create': true, 'users.edit': true, 'users.delete': true } } } }),
    useForm: (initial: Record<string, unknown>) => ({ data: { ...initial }, setData: vi.fn(), put: vi.fn(), post: vi.fn(), submit: vi.fn(), processing: false, errors: {} }),
    Link: ({ children, href, ...rest }: any) => <a href={href} {...rest}>{children}</a>,
    router: { delete: vi.fn(), get: vi.fn(), visit: vi.fn(), reload: vi.fn(), post: vi.fn() },
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, actions, pageHeader, children }: { title: string; actions?: React.ReactNode; pageHeader?: boolean; children: React.ReactNode }) => (
        <div>{pageHeader === false ? null : <h1>{title}</h1>}{actions}{children}</div>
    ),
}));

import UsersIndex from '@/pages/users/index';
import DepreciationForm from '@/pages/depreciations/create';
import Settings from '@/pages/settings/index';
import { ConfirmProvider } from '@/hooks/use-confirm';

afterEach(() => useDictionary('en', en));

const meta = { current_page: 1, last_page: 1, per_page: 25, total: 1 } as never;
const user = { id: 'u1', name: 'Erika Muster', email: 'erika@example.test', login_enabled: true, assets_count: 2 };

describe('German administration', () => {
    it('renders the users list in German', async () => {
        useDictionary('de', de);
        render(<><ConfirmProvider /><UsersIndex users={{ data: [user], meta }} /></>);
        expect(screen.getByRole('heading', { level: 1, name: 'Benutzer' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Neuer Benutzer' })).toBeInTheDocument();
        expect(screen.getByText('Personalnr.')).toBeInTheDocument();
        expect(screen.getByText('Aktiviert')).toBeInTheDocument();
        const trigger = screen.getByRole('button', { name: 'Actions for Erika Muster' });
        fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false, pointerType: 'mouse' });
        fireEvent.click(trigger);
        await act(() => new Promise<void>((resolve) => setTimeout(resolve, 20)));
        expect(screen.getByRole('menuitem', { name: 'Bearbeiten' })).toHaveAttribute('href', '/app/users/u1/edit');
    });

    it('renders the depreciation form in German', () => {
        useDictionary('de', de);
        render(<DepreciationForm typeOptions={[]} />);
        expect(screen.getByRole('heading', { level: 1, name: 'Neue Abschreibung' })).toBeInTheDocument();
        expect(screen.getByText('Nutzungsdauer (Monate)')).toBeInTheDocument();
    });

    it('renders the settings page in German without a server-sent dictionary', () => {
        useDictionary('de', de);
        render(<Settings
            options={{ mailDrivers: [], mailSchemes: [] }}
            settings={{
                general: { app_name: 'Inventorix', default_locale: 'de' }, mail: {}, storage: {},
                warranty: { enabled: false, recipients: [], lead_days: [] },
                alerts: { enabled: false, recipients: [], audit_interval_months: 12, audit_warning_days: 14, checkin_warning_days: 7, license_warning_days: 30, offboarding_warning_days: 14 },
                auth: {},
            }} />);
        expect(screen.getByRole('heading', { level: 1, name: 'Einstellungen' })).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: 'Allgemeine Einstellungen' })).toBeInTheDocument();
        expect(screen.getByLabelText(/Anwendungsname/)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Speichern' })).toBeInTheDocument();
    });
});

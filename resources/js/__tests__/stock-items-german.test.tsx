import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import de from '@/lang/de.json';
import en from '@/lang/en.json';
import { useDictionary } from '@/lib/i18n';

vi.mock('@inertiajs/react', () => ({
    usePage: () => ({ url: '/app/licenses', props: { auth: { user: null, can: { import: true, 'licenses.create': true, 'licenses.edit': true, 'licenses.delete': true } } } }),
    useForm: () => ({ data: { file: null }, setData: vi.fn(), post: vi.fn(), reset: vi.fn(), processing: false, errors: {} }),
    Link: ({ children, href, ...rest }: any) => <a href={href} {...rest}>{children}</a>,
    router: { delete: vi.fn(), get: vi.fn(), visit: vi.fn(), reload: vi.fn() },
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, actions, pageHeader = true, children }: { title: string; actions?: React.ReactNode; pageHeader?: boolean; children: React.ReactNode }) => (
        <div>{pageHeader && <><h1>{title}</h1>{actions}</>}{children}</div>
    ),
}));

import LicensesIndex from '@/pages/licenses/index';
import { HeldLicenses } from '@/components/licenses/held-licenses';
import { ConfirmProvider } from '@/hooks/use-confirm';

afterEach(() => useDictionary('en', en));

const meta = { current_page: 1, last_page: 1, per_page: 25, total: 1 } as never;
const row = {
    id: 'l1', name: 'CAD', category_name: null, manufacturer_name: null, licensed_to_name: null,
    seats: 3, free_seats: 1, low: false, expiration_date: null, expired: false,
};

describe('German stock items', () => {
    it('renders the licenses list in German', async () => {
        useDictionary('de', de);
        render(<><ConfirmProvider /><LicensesIndex licenses={{ data: [row], meta }} categoryOptions={[]} manufacturerOptions={[]} /></>);
        expect(screen.getByRole('heading', { level: 1, name: 'Lizenzen' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Neue Lizenz' })).toBeInTheDocument();
        expect(screen.getByText('Frei / Plätze')).toBeInTheDocument();
        // The row menu's own label comes from Brix's locale, which this test does not mount.
        const trigger = screen.getByRole('button', { name: 'Actions for CAD' });
        fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false, pointerType: 'mouse' });
        fireEvent.click(trigger);
        await act(() => new Promise<void>((resolve) => setTimeout(resolve, 20)));
        expect(screen.getByRole('menuitem', { name: 'Bearbeiten' })).toBeInTheDocument();
        expect(screen.getByRole('menuitem', { name: 'Löschen' })).toBeInTheDocument();
    });

    it('translates the held-licenses card', () => {
        useDictionary('de', de);
        render(<HeldLicenses licenses={[{ seat_id: 's', license_id: 'l1', name: 'CAD', checked_out_at: '01.11.2026' }]} empty="" />);
        expect(screen.getByText('Lizenzen (1)')).toBeInTheDocument();
        expect(screen.getByText('seit 01.11.2026')).toBeInTheDocument();
    });
});

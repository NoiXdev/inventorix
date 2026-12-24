import { render, screen, fireEvent, within, act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({ url: '/app/licenses/l1', props: {} as Record<string, unknown> }));
const post = vi.fn();
const del = vi.fn();
vi.mock('@inertiajs/react', () => ({
    usePage: () => page,
    useForm: (initial: Record<string, unknown>) => ({ data: initial, setData: vi.fn(), post: vi.fn(), reset: vi.fn(), processing: false, errors: {} }),
    Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a>,
    router: { reload: vi.fn(), post: (...a: unknown[]) => post(...a), delete: (...a: unknown[]) => del(...a) },
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, badges, actions, pageHeader = true, children }: { title: string; badges?: React.ReactNode; actions?: React.ReactNode; pageHeader?: boolean; children: React.ReactNode }) => (
        <div>{pageHeader && <><h1>{title}</h1>{badges}{actions}</>}{children}</div>
    ),
}));

import ShowLicense from '../show';
import { ConfirmProvider } from '@/hooks/use-confirm';

const openTab = (name: string | RegExp) => {
    const tab = screen.getByRole('tab', { name });
    fireEvent.mouseDown(tab);
    fireEvent.click(tab);
};
const head = () => document.querySelector('[data-slot="page-head-root"]') as HTMLElement;
const band = () => document.querySelector('[data-slot="status-band"]') as HTMLElement;
const fact = (label: string) => screen.getByText(label, { selector: 'dt' }).nextElementSibling as HTMLElement;
const history = [
    { id: 2, event: 'checked_out', event_label: 'Checked out', causer_name: 'Cara Causer', created_at: '2026-11-01 10:00:00', changes: [], note: 'Seat for Ada' },
    { id: 1, event: 'created', event_label: 'Created', causer_name: 'System', created_at: '2026-10-01 09:00:00', changes: [] },
];

const setCan = (can: Record<string, boolean>) => { page.props = { auth: { user: null, can } }; };

const license = {
    id: 'l1', name: 'CAD Suite', product_key: null, has_product_key: true, seats: 3, free_seats: 1, low: false,
    category_id: null, manufacturer_id: null, supplier_id: null, depreciation_id: null,
    category_name: null, manufacturer_name: null, supplier_name: null, depreciation_name: null,
    licensed_to_name: null, licensed_to_email: null, reassignable: false, maintained: false, requestable: false,
    purchase_date: null, purchase_cost: null, order_number: null, purchase_order: null,
    expiration_date: null, termination_date: null, min_amt: null, notes: null,
};
const seats = [
    { id: 's1', retired: false, holder: { type: 'user' as const, name: 'Ada', url: '/app/users/u1' }, checked_out_at: '2026-11-01', notes: null },
    { id: 's2', retired: true, holder: null, checked_out_at: null, notes: null },
    { id: 's3', retired: false, holder: null, checked_out_at: null, notes: null },
];

describe('License page', () => {
    beforeEach(() => { setCan({}); post.mockClear(); del.mockClear(); });

    it('lists seats as checked out, used up and free', () => {
        render(<ShowLicense license={license} seats={seats} history={[]} />);
        openTab(/^Seats/);
        expect(screen.getByRole('link', { name: 'User: Ada' })).toHaveAttribute('href', '/app/users/u1');
        expect(screen.getByText('Used up')).toBeInTheDocument();
        expect(screen.getByText('Free')).toBeInTheDocument();
    });

    it('shows the free seats in the status band, with the checkout action', () => {
        setCan({ 'licenses.checkout': true });
        render(<ShowLicense license={license} seats={seats} history={[]} />);
        expect(within(band()).getByText('1 of 3 free')).toBeInTheDocument();
        expect(within(band()).getByRole('button', { name: /Check out seat/ })).toBeEnabled();
        expect(within(head()).queryByRole('button', { name: /Check out seat/ })).not.toBeInTheDocument();
    });

    it('keeps the state in the band without the checkout permission', () => {
        render(<ShowLicense license={license} seats={seats} history={[]} />);
        expect(within(band()).getByText('1 of 3 free')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Check out seat/ })).not.toBeInTheDocument();
    });

    it('marks a low seat count in the band', () => {
        render(<ShowLicense license={{ ...license, low: true }} seats={seats} history={[]} />);
        expect(band().querySelector('svg')).not.toBeNull();
    });

    it('counts the expiry day itself as expired, like the list', () => {
        const d = new Date();
        const pad = (n: number) => String(n).padStart(2, '0');
        const today = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
        render(<ShowLicense license={{ ...license, expiration_date: today }} seats={seats} history={[]} />);
        expect(within(head()).getByText('Expired')).toBeInTheDocument();
    });

    it('badges an expired license in the head, and no other', () => {
        const { unmount } = render(<ShowLicense license={{ ...license, expiration_date: '2000-01-01' }} seats={seats} history={[]} />);
        expect(within(head()).getByText('Expired')).toBeInTheDocument();
        unmount();
        render(<ShowLicense license={{ ...license, expiration_date: '2999-01-01' }} seats={seats} history={[]} />);
        expect(within(head()).queryByText('Expired')).not.toBeInTheDocument();
    });

    it('opens the overview by default, and ?tab=seats opens the seats', async () => {
        const { unmount } = render(<ShowLicense license={license} seats={seats} history={[]} />);
        const main = screen.getByRole('tablist', { name: 'License sections' });
        expect(within(main).getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
        unmount();
        window.history.replaceState({}, '', '/app/licenses/l1?tab=seats');
        try {
            render(<ShowLicense license={license} seats={seats} history={[]} />);
            await act(async () => {});
            expect(within(screen.getByRole('tablist', { name: 'License sections' })).getByRole('tab', { name: /^Seats/ })).toHaveAttribute('aria-selected', 'true');
        } finally {
            window.history.replaceState({}, '', '/');
        }
    });

    it('shows the seat count on the tab and no count for zero seats', () => {
        const { unmount } = render(<ShowLicense license={license} seats={seats} history={[]} />);
        expect(screen.getByRole('tab', { name: /^Seats.*3/ })).toBeInTheDocument();
        unmount();
        render(<ShowLicense license={{ ...license, seats: 0, free_seats: 0 }} seats={[]} history={[]} />);
        expect(screen.getByRole('tab', { name: 'Seats' })).toBeInTheDocument();
    });

    it('asks before deleting, then deletes /app/licenses/{id}', async () => {
        setCan({ 'licenses.edit': true, 'licenses.delete': true });
        render(<><ConfirmProvider /><ShowLicense license={license} seats={seats.filter((s) => !s.holder)} history={[]} /></>);
        const buttons = within(head()).getAllByRole('button').filter((b) => !b.closest('[data-slot="status-band"]'));
        expect(buttons[buttons.length - 1]).toHaveAccessibleName('Delete');
        fireEvent.click(buttons[buttons.length - 1]);
        const dialog = await screen.findByRole('alertdialog', { name: 'Delete CAD Suite?' });
        expect(del).not.toHaveBeenCalled();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
        await vi.waitFor(() => expect(del).toHaveBeenCalledWith('/app/licenses/l1'));
    });

    it('draws Delete disabled with the reason while a seat has a holder', () => {
        setCan({ 'licenses.delete': true });
        render(<><ConfirmProvider /><ShowLicense license={license} seats={seats} history={[]} /></>);
        const button = within(head()).getByRole('button', { name: 'Delete' });
        expect(button).toBeDisabled();
        expect(button).toHaveAccessibleDescription('Check all seats in before deleting the license.');
        fireEvent.click(button);
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
        expect(del).not.toHaveBeenCalled();
    });

    it('draws Delete only with licenses.delete', () => {
        setCan({ 'licenses.edit': true });
        render(<ShowLicense license={license} seats={seats} history={[]} />);
        expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
    });

    it('offers check-out, check-in and edit only with their permissions', async () => {
        const { unmount } = render(<ShowLicense license={license} seats={seats} history={[]} />);
        expect(screen.queryByRole('button', { name: /Check out seat/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Check in/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument();
        unmount();

        setCan({ 'licenses.checkout': true, 'licenses.checkin': true, 'licenses.edit': true });
        render(<><ConfirmProvider /><ShowLicense license={license} seats={seats} history={[]} /></>);
        openTab(/^Seats/);
        expect(screen.getByRole('button', { name: /Check out seat/ })).toBeEnabled();
        expect(screen.getByRole('link', { name: 'Edit' })).toBeInTheDocument();

        openTab(/^Seats/);
        fireEvent.click(screen.getByRole('button', { name: 'Check in the seat of Ada' }));
        const dialog = await screen.findByRole('alertdialog', { name: 'Check in the seat of Ada?' });
        expect(dialog).toHaveTextContent('The license is not reassignable: the seat will be used up.');
        expect(post).not.toHaveBeenCalled();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Check in' }));
        await vi.waitFor(() => expect(post).toHaveBeenCalledWith('/app/license-seats/s1/checkin', {}, { preserveScroll: true }));
    });

    it('disables check-out without free seats, and says why', () => {
        setCan({ 'licenses.checkout': true });
        render(<ShowLicense license={{ ...license, free_seats: 0 }} seats={seats} history={[]} />);
        expect(screen.getByRole('button', { name: /Check out seat/ })).toBeDisabled();
        expect(screen.getByRole('button', { name: /Check out seat/ })).toHaveAccessibleDescription('No free seats');
    });

    it('groups the overview into General, Purchase and Seats, with the notes under them', () => {
        render(<ShowLicense license={{ ...license, category_name: 'Design', manufacturer_name: 'Autodesk', expiration_date: '2027-01-31', supplier_name: 'Acme', min_amt: 1, notes: 'Renew in December.\nAsk finance first.' }} seats={seats} history={[]} />);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(document.querySelector('[data-slot="detail-layout"]')).toBeNull();
        const group = (title: string) => screen.getByRole('heading', { level: 2, name: title }).closest('[data-slot="overview-group"]') as HTMLElement;
        const general = group('General');
        expect(within(general).getByText('Design')).toBeInTheDocument();
        expect(within(general).getByText('Autodesk')).toBeInTheDocument();
        expect(within(general).getByText('2027-01-31')).toBeInTheDocument();
        expect(within(general).getByText('Hidden (needs the permission to view product keys)')).toBeInTheDocument();
        expect(within(group('Purchasing and term')).getByText('Acme')).toBeInTheDocument();
        expect(within(group('Seats')).getByText('Minimum free seats')).toBeInTheDocument();
        expect(screen.getByRole('tablist', { name: 'License sections' })).toBeInTheDocument();
        const notes = within(fact('Notes')).getByText(/Renew in December/);
        expect(notes.textContent).toBe('Renew in December.\nAsk finance first.');
        expect(notes).toHaveClass('whitespace-pre-line');
    });

    it('reveals a visible product key on request', () => {
        render(<ShowLicense license={{ ...license, product_key: 'ABCD-1234' }} seats={seats} history={[]} />);
        expect(screen.queryByText('ABCD-1234')).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Show' }));
        expect(screen.getByText('ABCD-1234')).toBeInTheDocument();
    });

    it('renders the history as a timeline', () => {
        render(<ShowLicense license={license} seats={seats} history={history} />);
        const entries = within(screen.getByRole('list', { name: 'History' })).getAllByRole('listitem');
        expect(entries).toHaveLength(2);
        expect(within(entries[0]).getByText('Checked out')).toBeInTheDocument();
        expect(within(entries[0]).getByText('Seat for Ada')).toBeInTheDocument();
        expect(within(entries[1]).getByText('System')).toBeInTheDocument();
    });

    it('asks a plain question to check in the seat of a reassignable license', async () => {
        setCan({ 'licenses.checkin': true });
        render(<><ConfirmProvider /><ShowLicense license={{ ...license, reassignable: true }} seats={seats} history={[]} /></>);
        openTab(/^Seats/);
        fireEvent.click(screen.getByRole('button', { name: 'Check in the seat of Ada' }));
        const dialog = await screen.findByRole('dialog', { name: 'Check in the seat of Ada?' });
        expect(dialog).not.toHaveTextContent('used up');
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    });
});

import { render, screen, fireEvent, within, act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({ url: '/app/accessories/x1', props: {} as Record<string, unknown> }));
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

import ShowAccessory from '../show';
import { ConfirmProvider } from '@/hooks/use-confirm';

const openTab = (name: string | RegExp) => {
    const tab = screen.getByRole('tab', { name });
    fireEvent.mouseDown(tab);
    fireEvent.click(tab);
};
const head = () => document.querySelector('[data-slot="page-head-root"]') as HTMLElement;
const signals = () => document.querySelector('[data-slot="signal-row"]');
const fact = (label: string) => screen.getByText(label, { selector: 'dt' }).nextElementSibling as HTMLElement;

const setCan = (can: Record<string, boolean>) => { page.props = { auth: { user: null, can } }; };
const accessory = {
    id: 'x1', name: 'Headset', model_number: null, qty: 4, remaining: 1, min_amt: 2, default_purchase_cost: null,
    requestable: false, archived: false, notes: null, image_url: null, category_name: null, manufacturer_name: null,
    location_name: null, supplier_name: null, low_stock: true,
};
const checkouts = [
    { id: 'c1', holder: { type: 'user' as const, name: 'Ada', url: '/app/users/u1' }, checked_out_at: '2026-11-01', note: null },
    { id: 'c2', holder: { type: 'location' as const, name: 'Lager', url: null }, checked_out_at: '2026-11-02', note: 'spare' },
];

describe('Accessory page', () => {
    beforeEach(() => { setCan({}); post.mockClear(); del.mockClear(); });

    it('shows what is left and who has units', () => {
        render(<ShowAccessory accessory={accessory} checkouts={checkouts} history={[]} />);
        expect(screen.getByText('1 of 4 available')).toBeInTheDocument();
        openTab(/^Checked out/);
        expect(screen.getByRole('link', { name: 'User: Ada' })).toHaveAttribute('href', '/app/users/u1');
        expect(screen.getByText('Location: Lager')).toBeInTheDocument();
    });

    it('offers check-out and check-in only with their permissions', async () => {
        const { unmount } = render(<ShowAccessory accessory={accessory} checkouts={checkouts} history={[]} />);
        expect(screen.queryByRole('button', { name: /Check out/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Check in/ })).not.toBeInTheDocument();
        unmount();

        setCan({ 'accessories.checkout': true, 'accessories.checkin': true });
        render(<><ConfirmProvider /><ShowAccessory accessory={accessory} checkouts={checkouts} history={[]} /></>);
        openTab(/^Checked out/);
        expect(screen.getByRole('button', { name: /Check out/ })).toBeEnabled();
        fireEvent.click(screen.getByRole('button', { name: 'Check in the unit of Ada' }));
        const dialog = await screen.findByRole('dialog', { name: 'Check in the unit of Ada?' });
        expect(post).not.toHaveBeenCalled();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Check in' }));
        await vi.waitFor(() => expect(post).toHaveBeenCalledWith('/app/accessory-checkouts/c1/checkin', {}, { preserveScroll: true }));
    });

    it('cannot check out when none is left or it is archived', () => {
        setCan({ 'accessories.checkout': true });
        const { unmount } = render(<ShowAccessory accessory={{ ...accessory, remaining: 0 }} checkouts={[]} history={[]} />);
        expect(screen.getByRole('button', { name: /Check out/ })).toBeDisabled();
        expect(screen.getByRole('button', { name: /Check out/ })).toHaveAccessibleDescription('None left');
        unmount();
        render(<ShowAccessory accessory={{ ...accessory, archived: true }} checkouts={[]} history={[]} />);
        expect(screen.getByRole('button', { name: /Check out/ })).toBeDisabled();
        expect(screen.getByRole('button', { name: /Check out/ })).toHaveAccessibleDescription('Archived accessories cannot be checked out');
    });

    it('shows the main fields in the overview grid, with one heading', () => {
        render(<ShowAccessory accessory={{ ...accessory, category_name: 'Audio', manufacturer_name: 'Jabra', location_name: 'Store room', notes: 'Spare cushions\nin the drawer.' }} checkouts={checkouts} history={[]} />);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByRole('tablist', { name: 'Accessory sections' })).toBeInTheDocument();
        expect(within(fact('Category')).getByText('Audio')).toBeInTheDocument();
        expect(within(fact('Manufacturer')).getByText('Jabra')).toBeInTheDocument();
        expect(within(fact('Location')).getByText('Store room')).toBeInTheDocument();
        expect(within(fact('Minimum quantity')).getByText('2')).toBeInTheDocument();
        expect(within(fact('Notes')).getByText(/Spare cushions/)).toHaveClass('whitespace-pre-line');
        expect(screen.getByRole('tab', { name: /^Checked out.*2/ })).toBeInTheDocument();
    });

    it('falls back to the singular for an accessory without a name', () => {
        render(<ShowAccessory accessory={{ ...accessory, name: null }} checkouts={[]} history={[]} />);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Accessory');
        expect(within(head()).getByText('A')).toBeInTheDocument();
    });

    it('shows one blocked reason for an archived accessory with none left', () => {
        setCan({ 'accessories.checkout': true });
        render(<ShowAccessory accessory={{ ...accessory, remaining: 0, archived: true }} checkouts={[]} history={[]} />);
        expect(signals()).not.toBeNull();
        expect(within(signals() as HTMLElement).getAllByText(/./)).toHaveLength(1);
        expect(within(signals() as HTMLElement).getByText('Archived accessories cannot be checked out')).toBeInTheDocument();
        expect(within(signals() as HTMLElement).queryByText('None left')).not.toBeInTheDocument();
    });

    it('shows the none-left reason when only the stock is gone', () => {
        setCan({ 'accessories.checkout': true });
        render(<ShowAccessory accessory={{ ...accessory, remaining: 0 }} checkouts={[]} history={[]} />);
        expect(within(signals() as HTMLElement).getByText('None left')).toBeInTheDocument();
    });

    it('shows no signal row with stock left, or without the checkout permission', () => {
        setCan({ 'accessories.checkout': true });
        const { unmount } = render(<ShowAccessory accessory={accessory} checkouts={[]} history={[]} />);
        expect(signals()).toBeNull();
        unmount();
        setCan({});
        render(<ShowAccessory accessory={{ ...accessory, remaining: 0 }} checkouts={[]} history={[]} />);
        expect(signals()).toBeNull();
    });

    it('marks low stock in the badge, and only then', () => {
        const { unmount } = render(<ShowAccessory accessory={accessory} checkouts={[]} history={[]} />);
        expect(screen.getByText('1 of 4 available').querySelector('svg')).not.toBeNull();
        unmount();
        render(<ShowAccessory accessory={{ ...accessory, low_stock: false }} checkouts={[]} history={[]} />);
        expect(screen.getByText('1 of 4 available').querySelector('svg')).toBeNull();
    });

    it('opens the overview by default, and ?tab=checkouts opens the checkouts', async () => {
        const { unmount } = render(<ShowAccessory accessory={accessory} checkouts={checkouts} history={[]} />);
        const main = screen.getByRole('tablist', { name: 'Accessory sections' });
        expect(within(main).getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
        unmount();
        window.history.replaceState({}, '', '/app/accessories/x1?tab=checkouts');
        try {
            render(<ShowAccessory accessory={accessory} checkouts={checkouts} history={[]} />);
            await act(async () => {});
            expect(within(screen.getByRole('tablist', { name: 'Accessory sections' })).getByRole('tab', { name: /^Checked out/ })).toHaveAttribute('aria-selected', 'true');
        } finally {
            window.history.replaceState({}, '', '/');
        }
    });

    it('orders the head actions: check-out, edit, delete', () => {
        setCan({ 'accessories.checkout': true, 'accessories.edit': true, 'accessories.delete': true });
        render(<ShowAccessory accessory={accessory} checkouts={[]} history={[]} />);
        const checkout = within(head()).getByRole('button', { name: /Check out/ });
        const edit = within(head()).getByRole('link', { name: 'Edit' });
        const del = within(head()).getByRole('button', { name: 'Delete' });
        expect(checkout.compareDocumentPosition(edit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(edit.compareDocumentPosition(del) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('asks before deleting, then deletes /app/accessories/{id}', async () => {
        setCan({ 'accessories.delete': true });
        render(<><ConfirmProvider /><ShowAccessory accessory={accessory} checkouts={[]} history={[]} /></>);
        fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
        const dialog = await screen.findByRole('alertdialog', { name: 'Delete Headset?' });
        expect(del).not.toHaveBeenCalled();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
        await vi.waitFor(() => expect(del).toHaveBeenCalledWith('/app/accessories/x1'));
    });

    it('draws Delete disabled with the reason while units are checked out', () => {
        setCan({ 'accessories.delete': true });
        render(<><ConfirmProvider /><ShowAccessory accessory={accessory} checkouts={checkouts} history={[]} /></>);
        const button = within(head()).getByRole('button', { name: 'Delete' });
        expect(button).toBeDisabled();
        expect(button).toHaveAccessibleDescription('Check every unit in before deleting the accessory.');
        fireEvent.click(button);
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
        expect(del).not.toHaveBeenCalled();
    });

    it('draws Delete only with accessories.delete', () => {
        setCan({ 'accessories.edit': true });
        render(<ShowAccessory accessory={accessory} checkouts={[]} history={[]} />);
        expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
    });

    it('renders the history as a timeline', () => {
        const history = [
            { id: 2, event: 'checked_out', event_label: 'Checked out', causer_name: 'Cara Causer', created_at: '2026-11-01 10:00:00', changes: [], note: 'For the call centre' },
            { id: 1, event: 'created', event_label: 'Created', causer_name: 'System', created_at: '2026-10-01 09:00:00', changes: [] },
        ];
        render(<ShowAccessory accessory={accessory} checkouts={checkouts} history={history} />);
        openTab('History');
        const entries = within(screen.getByRole('list', { name: 'History' })).getAllByRole('listitem');
        expect(entries).toHaveLength(2);
        expect(within(entries[0]).getByText('For the call centre')).toBeInTheDocument();
        expect(within(entries[1]).getByText('Created')).toBeInTheDocument();
    });

    it('shows an empty state when nothing is checked out', () => {
        render(<ShowAccessory accessory={accessory} checkouts={[]} history={[]} />);
        openTab(/^Checked out/);
        expect(screen.getByText('Nothing is checked out.')).toBeInTheDocument();
    });
});

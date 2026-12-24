import { render, screen, fireEvent, within, act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({ url: '/app/components/x1', props: {} as Record<string, unknown> }));
const post = vi.hoisted(() => vi.fn());
const del = vi.hoisted(() => vi.fn());
vi.mock('@inertiajs/react', () => ({
    usePage: () => page,
    useForm: (initial: Record<string, unknown>) => ({ data: initial, setData: vi.fn(), post, reset: vi.fn(), processing: false, errors: {} }),
    Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a>,
    router: { reload: vi.fn(), post: vi.fn(), delete: (...a: unknown[]) => del(...a) },
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, badges, actions, pageHeader = true, children }: { title: string; badges?: React.ReactNode; actions?: React.ReactNode; pageHeader?: boolean; children: React.ReactNode }) => (
        <div>{pageHeader && <><h1>{title}</h1>{badges}{actions}</>}{children}</div>
    ),
}));

import ShowComponent from '../show';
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
const component = {
    id: 'x1', name: 'RAM 16GB', model_number: null, serial: null, qty: 5, min_amt: 2, purchase_cost: null, purchase_date: null,
    order_number: null, notes: null, image_url: null, category_name: null, manufacturer_name: null, location_name: null,
    supplier_name: null, checked_out: 4, remaining: 1, low_stock: true,
};
const checkouts = [
    { id: 'c1', qty: 3, asset: { name: 'Server 1', url: '/app/assets/a1' }, checked_out_at: '2026-11-01', note: null },
];

describe('Component page', () => {
    beforeEach(() => { setCan({}); post.mockClear(); del.mockClear(); });

    it('shows what is left and where units are installed', () => {
        render(<ShowComponent component={component} checkouts={checkouts} history={[]} />);
        expect(screen.getByText('1 of 5 available')).toBeInTheDocument();
        openTab(/^Checked out/);
        expect(screen.getByRole('link', { name: 'Server 1' })).toHaveAttribute('href', '/app/assets/a1');
        expect(screen.getByText('3')).toBeInTheDocument();
    });

    it('offers check-out and check-in only with their permissions', () => {
        const { unmount } = render(<ShowComponent component={component} checkouts={checkouts} history={[]} />);
        expect(screen.queryByRole('button', { name: /Check out/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Check in/ })).not.toBeInTheDocument();
        unmount();

        setCan({ 'components.checkout': true, 'components.checkin': true });
        render(<ShowComponent component={component} checkouts={checkouts} history={[]} />);
        expect(screen.getByRole('button', { name: /Check out/ })).toBeEnabled();
        openTab(/^Checked out/);
        expect(screen.getByRole('button', { name: /Check in/ })).toBeInTheDocument();
    });

    it('asks for a quantity when checking in', () => {
        setCan({ 'components.checkin': true });
        render(<ShowComponent component={component} checkouts={checkouts} history={[]} />);
        openTab(/^Checked out/);
        fireEvent.click(screen.getByRole('button', { name: 'Check in from Server 1' }));
        const dialog = screen.getByRole('dialog', { name: 'Check in' });
        expect(dialog).toHaveTextContent('3 installed in Server 1.');
        expect(within(dialog).getByLabelText(/Quantity to check in/)).toHaveValue(3);
        fireEvent.click(within(dialog).getByRole('button', { name: 'Check in' }));
        expect(post).toHaveBeenCalledWith('/app/component-assets/c1/checkin', expect.anything());
    });

    it('cannot check out when none is left', () => {
        setCan({ 'components.checkout': true });
        render(<ShowComponent component={{ ...component, remaining: 0 }} checkouts={[]} history={[]} />);
        expect(screen.getByRole('button', { name: /Check out/ })).toBeDisabled();
        expect(screen.getByRole('button', { name: /Check out/ })).toHaveAccessibleDescription('None left');
    });

    it('shows the main fields in the overview grid, with one heading', () => {
        render(<ShowComponent component={{ ...component, category_name: 'Memory', serial: 'RAM-77', location_name: 'Rack 2', supplier_name: 'Acme', order_number: 'PO-3', notes: 'DDR4 only.' }} checkouts={checkouts} history={[]} />);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByRole('tablist', { name: 'Component sections' })).toBeInTheDocument();
        expect(within(fact('Category')).getByText('Memory')).toBeInTheDocument();
        expect(within(fact('Serial number')).getByText('RAM-77')).toBeInTheDocument();
        expect(within(fact('Location')).getByText('Rack 2')).toBeInTheDocument();
        expect(within(fact('Available / quantity')).getByText('1 / 5')).toBeInTheDocument();
        expect(within(fact('Minimum quantity')).getByText('2')).toBeInTheDocument();
        expect(within(fact('Supplier')).getByText('Acme')).toBeInTheDocument();
        expect(within(fact('Order number')).getByText('PO-3')).toBeInTheDocument();
        expect(within(fact('Notes')).getByText('DDR4 only.')).toHaveClass('whitespace-pre-line');
        expect(screen.getByRole('tab', { name: /^Checked out.*1/ })).toBeInTheDocument();
    });

    it('shows the none-left reason in the signal row, only with the checkout permission', () => {
        setCan({ 'components.checkout': true });
        const { unmount } = render(<ShowComponent component={{ ...component, remaining: 0 }} checkouts={[]} history={[]} />);
        expect(within(signals() as HTMLElement).getByText('None left')).toBeInTheDocument();
        unmount();
        render(<ShowComponent component={component} checkouts={[]} history={[]} />);
        expect(signals()).toBeNull();
    });

    it('shows no signal row without the checkout permission', () => {
        render(<ShowComponent component={{ ...component, remaining: 0 }} checkouts={[]} history={[]} />);
        expect(signals()).toBeNull();
    });

    it('marks low stock in the badge, and only then', () => {
        const { unmount } = render(<ShowComponent component={component} checkouts={[]} history={[]} />);
        expect(screen.getByText('1 of 5 available').querySelector('svg')).not.toBeNull();
        unmount();
        render(<ShowComponent component={{ ...component, low_stock: false }} checkouts={[]} history={[]} />);
        expect(screen.getByText('1 of 5 available').querySelector('svg')).toBeNull();
    });

    it('opens the overview by default, and ?tab=checkouts opens the checkout list', async () => {
        const { unmount } = render(<ShowComponent component={component} checkouts={checkouts} history={[]} />);
        const main = screen.getByRole('tablist', { name: 'Component sections' });
        expect(within(main).getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
        unmount();
        window.history.replaceState({}, '', '/app/components/x1?tab=checkouts');
        try {
            render(<ShowComponent component={component} checkouts={checkouts} history={[]} />);
            await act(async () => {});
            expect(within(screen.getByRole('tablist', { name: 'Component sections' })).getByRole('tab', { name: /^Checked out/ })).toHaveAttribute('aria-selected', 'true');
        } finally {
            window.history.replaceState({}, '', '/');
        }
    });

    it('orders the head actions: check-out, edit, delete', () => {
        setCan({ 'components.checkout': true, 'components.edit': true, 'components.delete': true });
        render(<ShowComponent component={component} checkouts={[]} history={[]} />);
        const checkout = within(head()).getByRole('button', { name: /Check out/ });
        const edit = within(head()).getByRole('link', { name: 'Edit' });
        const remove = within(head()).getByRole('button', { name: 'Delete' });
        expect(checkout.compareDocumentPosition(edit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(edit.compareDocumentPosition(remove) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('asks before deleting, then deletes /app/components/{id}', async () => {
        setCan({ 'components.delete': true });
        render(<><ConfirmProvider /><ShowComponent component={component} checkouts={[]} history={[]} /></>);
        fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
        const dialog = await screen.findByRole('alertdialog', { name: 'Delete RAM 16GB?' });
        expect(del).not.toHaveBeenCalled();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
        await vi.waitFor(() => expect(del).toHaveBeenCalledWith('/app/components/x1'));
    });

    it('draws Delete disabled with the reason while units are checked out', () => {
        setCan({ 'components.delete': true });
        render(<><ConfirmProvider /><ShowComponent component={component} checkouts={checkouts} history={[]} /></>);
        const button = within(head()).getByRole('button', { name: 'Delete' });
        expect(button).toBeDisabled();
        expect(button).toHaveAccessibleDescription('Check every unit in before deleting the component.');
        fireEvent.click(button);
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
        expect(del).not.toHaveBeenCalled();
    });

    it('draws Delete only with components.delete', () => {
        setCan({ 'components.edit': true });
        render(<ShowComponent component={component} checkouts={[]} history={[]} />);
        expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
    });

    it('shows an empty state when nothing is checked out', () => {
        render(<ShowComponent component={component} checkouts={[]} history={[]} />);
        openTab(/^Checked out/);
        expect(screen.getByText('Nothing is checked out.')).toBeInTheDocument();
    });

    it('renders the history as a timeline', () => {
        const history = [
            { id: 2, event: 'checked_out', event_label: 'Checked out', causer_name: 'Cara Causer', created_at: '2026-11-01 10:00:00', changes: [], note: 'Into Server 1' },
            { id: 1, event: 'created', event_label: 'Created', causer_name: 'System', created_at: '2026-10-01 09:00:00', changes: [] },
        ];
        render(<ShowComponent component={component} checkouts={checkouts} history={history} />);
        openTab('History');
        const entries = within(screen.getByRole('list', { name: 'History' })).getAllByRole('listitem');
        expect(entries).toHaveLength(2);
        expect(within(entries[0]).getByText('Into Server 1')).toBeInTheDocument();
        expect(within(entries[1]).getByText('System')).toBeInTheDocument();
    });
});

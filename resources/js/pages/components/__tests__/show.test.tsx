import { render, screen, fireEvent, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({ url: '/app/components/x1', props: {} as Record<string, unknown> }));
const post = vi.hoisted(() => vi.fn());
vi.mock('@inertiajs/react', () => ({
    usePage: () => page,
    useForm: (initial: Record<string, unknown>) => ({ data: initial, setData: vi.fn(), post, reset: vi.fn(), processing: false, errors: {} }),
    Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a>,
    router: { reload: vi.fn(), post: vi.fn() },
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, badges, actions, children }: { title: string; badges?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode }) => (
        <div><h1>{title}</h1>{badges}{actions}{children}</div>
    ),
}));

import ShowComponent from '../show';

const openTab = (name: string | RegExp) => {
    const tab = screen.getByRole('tab', { name });
    fireEvent.mouseDown(tab);
    fireEvent.click(tab);
};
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
    beforeEach(() => { setCan({}); post.mockClear(); });

    it('shows what is left and where units are installed', () => {
        render(<ShowComponent component={component} checkouts={checkouts} history={[]} />);
        expect(screen.getByText('1 of 5 available')).toBeInTheDocument();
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
        expect(screen.getByRole('button', { name: /Check in/ })).toBeInTheDocument();
    });

    it('asks for a quantity when checking in', () => {
        setCan({ 'components.checkin': true });
        render(<ShowComponent component={component} checkouts={checkouts} history={[]} />);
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

    it('shows the component\'s main fields beside the tabs, with one heading', () => {
        render(<ShowComponent component={{ ...component, category_name: 'Memory', serial: 'RAM-77', location_name: 'Rack 2', notes: 'DDR4 only.' }} checkouts={checkouts} history={[]} />);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(document.querySelector('[data-slot="detail-layout"]')).not.toBeNull();
        expect(within(fact('Category')).getByText('Memory')).toBeInTheDocument();
        expect(within(fact('Serial number')).getByText('RAM-77')).toBeInTheDocument();
        expect(within(fact('Location')).getByText('Rack 2')).toBeInTheDocument();
        expect(screen.getByRole('tablist', { name: 'Component sections' })).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: 'Checked out (1)' })).toBeInTheDocument();
        openTab('Details');
        expect(within(fact('Notes')).getByText('DDR4 only.')).toHaveClass('whitespace-pre-line');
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

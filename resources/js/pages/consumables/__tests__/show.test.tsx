import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({ url: '/app/consumables/c1', props: {} as Record<string, unknown> }));
vi.mock('@inertiajs/react', () => ({
    usePage: () => page,
    useForm: (initial: Record<string, unknown>) => ({ data: initial, setData: vi.fn(), post: vi.fn(), reset: vi.fn(), processing: false, errors: {} }),
    Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a>,
    router: { reload: vi.fn(), post: vi.fn() },
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, badges, actions, children }: { title: string; badges?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode }) => (
        <div><h1>{title}</h1>{badges}{actions}{children}</div>
    ),
}));

import ShowConsumable from '../show';

const openTab = (name: string | RegExp) => {
    const tab = screen.getByRole('tab', { name });
    fireEvent.mouseDown(tab);
    fireEvent.click(tab);
};
const fact = (label: string) => screen.getByText(label, { selector: 'dt' }).nextElementSibling as HTMLElement;

const setCan = (can: Record<string, boolean>) => { page.props = { auth: { user: null, can } }; };
const consumable = {
    id: 'c1', name: 'Toner', model_number: null, item_no: 'CF259A', qty: 10, min_amt: 2, purchase_cost: null, purchase_date: null,
    order_number: null, requestable: false, archived: false, notes: null, image_url: null, category_name: null, manufacturer_name: null,
    location_name: null, supplier_name: null, handed_out: 7, remaining: 3, low_stock: false,
};
const assignments = [
    { id: 'a1', user_name: 'Ada', user_url: '/app/users/u1', qty: 5, checked_out_at: '2026-11-01', note: null },
    { id: 'a2', user_name: 'Gone User', user_url: null, qty: 2, checked_out_at: '2026-10-01', note: null },
];

describe('Consumable page', () => {
    beforeEach(() => setCan({}));

    it('shows what is left and who got what', () => {
        render(<ShowConsumable consumable={consumable} assignments={assignments} history={[]} />);
        expect(screen.getByText('3 of 10 left')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Ada' })).toHaveAttribute('href', '/app/users/u1');
        expect(screen.getByText('Gone User (deleted)')).toBeInTheDocument();
    });

    it('offers check-out only with the permission and while some are left', () => {
        const { unmount } = render(<ShowConsumable consumable={consumable} assignments={[]} history={[]} />);
        expect(screen.queryByRole('button', { name: /Check out/ })).not.toBeInTheDocument();
        unmount();
        setCan({ 'consumables.checkout': true });
        const second = render(<ShowConsumable consumable={consumable} assignments={[]} history={[]} />);
        expect(screen.getByRole('button', { name: /Check out/ })).toBeEnabled();
        second.unmount();
        render(<ShowConsumable consumable={{ ...consumable, remaining: 0 }} assignments={[]} history={[]} />);
        expect(screen.getByRole('button', { name: /Check out/ })).toBeDisabled();
        expect(screen.getByRole('button', { name: /Check out/ })).toHaveAccessibleDescription('None left');
    });

    it('shows the consumable\'s main fields beside the tabs, with one heading', () => {
        render(<ShowConsumable consumable={{ ...consumable, category_name: 'Printing', manufacturer_name: 'HP', location_name: 'Copy room', notes: 'Order in packs of 5.' }} assignments={assignments} history={[]} />);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(document.querySelector('[data-slot="detail-layout"]')).not.toBeNull();
        expect(within(fact('Category')).getByText('Printing')).toBeInTheDocument();
        expect(within(fact('Item number')).getByText('CF259A')).toBeInTheDocument();
        expect(within(fact('Location')).getByText('Copy room')).toBeInTheDocument();
        expect(screen.getByRole('tablist', { name: 'Consumable sections' })).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: 'Handed out (7)' })).toBeInTheDocument();
        openTab('Details');
        expect(within(fact('Notes')).getByText('Order in packs of 5.')).toHaveClass('whitespace-pre-line');
    });

    it('renders the history as a timeline', () => {
        const history = [
            { id: 2, event: 'checked_out', event_label: 'Checked out', causer_name: 'Cara Causer', created_at: '2026-11-01 10:00:00', changes: [], note: 'Two for Ada' },
            { id: 1, event: 'created', event_label: 'Created', causer_name: 'System', created_at: '2026-10-01 09:00:00', changes: [] },
        ];
        render(<ShowConsumable consumable={consumable} assignments={assignments} history={history} />);
        openTab('History');
        const entries = within(screen.getByRole('list', { name: 'History' })).getAllByRole('listitem');
        expect(entries).toHaveLength(2);
        expect(within(entries[0]).getByText('Two for Ada')).toBeInTheDocument();
        expect(within(entries[1]).getByText('System')).toBeInTheDocument();
    });
});

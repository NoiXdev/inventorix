import { render, screen, fireEvent, within, act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({ url: '/app/consumables/c1', props: {} as Record<string, unknown> }));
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

import ShowConsumable from '../show';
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
const consumable = {
    id: 'c1', name: 'Toner', model_number: null, item_no: 'CF259A', qty: 10, min_amt: 2, purchase_cost: null, purchase_date: null,
    order_number: null, requestable: false, archived: false, notes: null, image_url: null, category_name: null, manufacturer_name: null,
    location_name: null, supplier_name: null, handed_out: 7, remaining: 3, low_stock: false,
};
const assignments = [
    { id: 'a1', user_name: 'Ada', user_url: '/app/users/u1', qty: 5, checked_out_at: '2026-11-01', note: null },
    { id: 'a2', user_name: 'Gone User', user_url: null, qty: 2, checked_out_at: '2026-10-01', note: null },
];
const ui = (over: Record<string, unknown> = {}, list = assignments, history: unknown[] = []) =>
    <ShowConsumable consumable={{ ...consumable, ...over }} assignments={list} history={history as never} />;

describe('Consumable page', () => {
    beforeEach(() => { setCan({}); del.mockClear(); });

    it('shows what is left and who got what', () => {
        render(ui());
        expect(screen.getByText('3 of 10 left')).toBeInTheDocument();
        openTab(/^Handed out/);
        expect(screen.getByRole('link', { name: 'Ada' })).toHaveAttribute('href', '/app/users/u1');
        expect(screen.getByText('Gone User (deleted)')).toBeInTheDocument();
    });

    it('offers check-out only with the permission and while some are left', () => {
        const { unmount } = render(ui({}, []));
        expect(screen.queryByRole('button', { name: /Check out/ })).not.toBeInTheDocument();
        unmount();
        setCan({ 'consumables.checkout': true });
        const second = render(ui({}, []));
        expect(screen.getByRole('button', { name: /Check out/ })).toBeEnabled();
        second.unmount();
        render(ui({ remaining: 0 }, []));
        expect(screen.getByRole('button', { name: /Check out/ })).toBeDisabled();
        expect(screen.getByRole('button', { name: /Check out/ })).toHaveAccessibleDescription('None left');
    });

    it('shows the main fields in the overview grid, with one heading', () => {
        render(ui({ category_name: 'Printing', manufacturer_name: 'HP', location_name: 'Copy room', supplier_name: 'Acme', order_number: 'PO-9', notes: 'Order in packs of 5.' }));
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByRole('tablist', { name: 'Consumable sections' })).toBeInTheDocument();
        expect(within(fact('Category')).getByText('Printing')).toBeInTheDocument();
        expect(within(fact('Item number')).getByText('CF259A')).toBeInTheDocument();
        expect(within(fact('Location')).getByText('Copy room')).toBeInTheDocument();
        expect(within(fact('Minimum quantity')).getByText('2')).toBeInTheDocument();
        expect(within(fact('Supplier')).getByText('Acme')).toBeInTheDocument();
        expect(within(fact('Order number')).getByText('PO-9')).toBeInTheDocument();
        expect(within(fact('Notes')).getByText('Order in packs of 5.')).toHaveClass('whitespace-pre-line');
        expect(screen.getByRole('tab', { name: /^Handed out.*7/ })).toBeInTheDocument();
    });

    it('shows one blocked reason for an archived consumable with none left', () => {
        setCan({ 'consumables.checkout': true });
        render(ui({ remaining: 0, archived: true }, []));
        expect(signals()).not.toBeNull();
        expect(within(signals() as HTMLElement).getAllByText(/./)).toHaveLength(1);
        expect(within(signals() as HTMLElement).getByText('Archived consumables cannot be checked out')).toBeInTheDocument();
        expect(within(signals() as HTMLElement).queryByText('None left')).not.toBeInTheDocument();
    });

    it('shows the none-left reason when only the stock is gone', () => {
        setCan({ 'consumables.checkout': true });
        render(ui({ remaining: 0 }, []));
        expect(within(signals() as HTMLElement).getByText('None left')).toBeInTheDocument();
    });

    it('shows no signal row with stock left, or without the checkout permission', () => {
        setCan({ 'consumables.checkout': true });
        const { unmount } = render(ui({}, []));
        expect(signals()).toBeNull();
        unmount();
        setCan({});
        render(ui({ remaining: 0 }, []));
        expect(signals()).toBeNull();
    });

    it('marks low stock in the badge, and only then', () => {
        const { unmount } = render(ui({ low_stock: true }, []));
        expect(screen.getByText('3 of 10 left').querySelector('svg')).not.toBeNull();
        unmount();
        render(ui({}, []));
        expect(screen.getByText('3 of 10 left').querySelector('svg')).toBeNull();
    });

    it('opens the overview by default, and ?tab=assignments opens the handed-out list', async () => {
        const { unmount } = render(ui());
        const main = screen.getByRole('tablist', { name: 'Consumable sections' });
        expect(within(main).getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
        unmount();
        window.history.replaceState({}, '', '/app/consumables/c1?tab=assignments');
        try {
            render(ui());
            await act(async () => {});
            expect(within(screen.getByRole('tablist', { name: 'Consumable sections' })).getByRole('tab', { name: /^Handed out/ })).toHaveAttribute('aria-selected', 'true');
        } finally {
            window.history.replaceState({}, '', '/');
        }
    });

    it('orders the head actions: check-out, edit, delete', () => {
        setCan({ 'consumables.checkout': true, 'consumables.edit': true, 'consumables.delete': true });
        render(ui({}, []));
        const checkout = within(head()).getByRole('button', { name: /Check out/ });
        const edit = within(head()).getByRole('link', { name: 'Edit' });
        const del = within(head()).getByRole('button', { name: 'Delete' });
        expect(checkout.compareDocumentPosition(edit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(edit.compareDocumentPosition(del) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('asks before deleting, then deletes /app/consumables/{id}', async () => {
        setCan({ 'consumables.delete': true });
        render(<><ConfirmProvider />{ui({}, [])}</>);
        fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
        const dialog = await screen.findByRole('alertdialog', { name: 'Delete Toner?' });
        expect(del).not.toHaveBeenCalled();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
        await vi.waitFor(() => expect(del).toHaveBeenCalledWith('/app/consumables/c1'));
    });

    it('draws Delete only with consumables.delete', () => {
        setCan({ 'consumables.edit': true });
        render(ui({}, []));
        expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
    });

    it('renders the history as a timeline', () => {
        const history = [
            { id: 2, event: 'checked_out', event_label: 'Checked out', causer_name: 'Cara Causer', created_at: '2026-11-01 10:00:00', changes: [], note: 'Two for Ada' },
            { id: 1, event: 'created', event_label: 'Created', causer_name: 'System', created_at: '2026-10-01 09:00:00', changes: [] },
        ];
        render(ui({}, assignments, history));
        openTab('History');
        const entries = within(screen.getByRole('list', { name: 'History' })).getAllByRole('listitem');
        expect(entries).toHaveLength(2);
        expect(within(entries[0]).getByText('Two for Ada')).toBeInTheDocument();
        expect(within(entries[1]).getByText('System')).toBeInTheDocument();
    });

    it('shows an empty state when nothing was handed out', () => {
        render(ui({}, []));
        openTab(/^Handed out/);
        expect(screen.getByText('Nothing was handed out yet.')).toBeInTheDocument();
    });
});

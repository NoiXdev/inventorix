import { render, screen, fireEvent, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({ url: '/app/kits/k1', props: {} as Record<string, unknown> }));
const del = vi.fn();
vi.mock('@inertiajs/react', () => ({
    usePage: () => page,
    router: { delete: (...a: unknown[]) => del(...a) },
    Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a>,
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

const head = () => document.querySelector('[data-slot="page-head-root"]') as HTMLElement;
const band = () => document.querySelector('[data-slot="status-band"]') as HTMLElement;

import ShowKit from '../show';
import { ConfirmProvider } from '@/hooks/use-confirm';

const setCan = (can: Record<string, boolean>) => { page.props = { auth: { user: null, can } }; };
const kit = { id: 'k1', name: 'New hire', notes: null };
const lines = [
    { id: 'l1', type: 'accessory' as const, item_id: 'a1', name: 'Mouse', qty: 2, available: true, url: '/app/accessories/a1' },
    { id: 'l2', type: 'license' as const, item_id: 'b1', name: 'Office', qty: 1, available: false, url: null },
];

describe('Kit page', () => {
    beforeEach(() => { setCan({}); del.mockClear(); });

    it('lists lines with their availability', () => {
        render(<ShowKit kit={kit} lines={lines} />);
        expect(screen.getByRole('link', { name: 'Mouse' })).toHaveAttribute('href', '/app/accessories/a1');
        expect(screen.getByText('Available')).toBeInTheDocument();
        expect(screen.getByText('Deleted')).toBeInTheDocument();
    });

    it('offers check-out in the band only with the permission', () => {
        const { unmount } = render(<ShowKit kit={kit} lines={lines} />);
        expect(screen.queryByRole('link', { name: /Check out/ })).not.toBeInTheDocument();
        unmount();
        setCan({ 'kits.checkout': true });
        render(<ShowKit kit={kit} lines={lines} />);
        const link = screen.getByRole('link', { name: /Check out/ });
        expect(link).toHaveAttribute('href', '/app/kits/k1/checkout');
        expect(band()).toContainElement(link);
        expect(head()).not.toContainElement(link);
    });

    it('says all items are available in the band', () => {
        render(<ShowKit kit={kit} lines={lines.map((l) => ({ ...l, available: true }))} />);
        expect(band()).toHaveTextContent('All 2 items available');
        expect(band()).not.toHaveTextContent('no longer exist');
    });

    it('says how many items no longer exist', () => {
        render(<ShowKit kit={kit} lines={lines} />);
        expect(band()).toHaveTextContent('1 of 2 items no longer exist');
        expect(band()).not.toHaveTextContent('All 2 items available');
    });

    it('draws the contents without a tab bar, with the notes under the table', () => {
        render(<ShowKit kit={{ ...kit, notes: 'For every new starter.\nAsk IT first.' }} lines={lines} />);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
        const table = screen.getByRole('table');
        expect(table).toHaveTextContent('Accessory');
        const notes = within(screen.getByText('Notes', { selector: 'dt' }).nextElementSibling as HTMLElement).getByText(/For every new starter/);
        expect(notes.textContent).toBe('For every new starter.\nAsk IT first.');
        expect(notes).toHaveClass('whitespace-pre-line');
        expect(table.compareDocumentPosition(notes) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('shows the empty state and no check-out action for a kit without lines', () => {
        setCan({ 'kits.checkout': true });
        render(<ShowKit kit={kit} lines={[]} />);
        expect(band()).toHaveTextContent('The kit is empty.');
        expect(screen.getAllByText('The kit is empty.')).toHaveLength(1);
        expect(screen.queryByRole('link', { name: /Check out/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });

    it('puts Edit before Delete in the head, and asks before deleting', async () => {
        setCan({ 'kits.edit': true, 'kits.delete': true });
        render(<><ConfirmProvider /><ShowKit kit={kit} lines={lines} /></>);
        const edit = within(head()).getByRole('link', { name: 'Edit' });
        const del_ = within(head()).getByRole('button', { name: 'Delete' });
        expect(edit.compareDocumentPosition(del_) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        fireEvent.click(del_);
        const dialog = await screen.findByRole('alertdialog', { name: 'Delete New hire?' });
        expect(del).not.toHaveBeenCalled();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
        await vi.waitFor(() => expect(del).toHaveBeenCalledWith('/app/kits/k1'));
    });

    it('draws Edit and Delete only with their permissions', () => {
        render(<ShowKit kit={kit} lines={lines} />);
        expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
    });
});

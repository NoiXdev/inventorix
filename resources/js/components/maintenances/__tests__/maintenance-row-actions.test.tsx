import { render, screen, fireEvent, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { post, del, can, notify } = vi.hoisted(() => ({
    post: vi.fn(), del: vi.fn(), can: vi.fn(), notify: { error: vi.fn(), success: vi.fn() },
}));
vi.mock('@inertiajs/react', async () => {
    const actual = await vi.importActual<object>('@inertiajs/react');
    return { ...actual, router: { post, delete: del } };
});
vi.mock('@/hooks/use-can', () => ({ useCan: () => can }));
vi.mock('@/lib/notify', () => ({ notify }));

import { ConfirmProvider } from '@/hooks/use-confirm';
import { MaintenanceRowActions } from '../maintenance-row-actions';
import type { MaintenanceRow } from '../types';

const open: MaintenanceRow = {
    id: 'm1', asset_id: 'a1', asset_name: 'Laptop', asset_tag: 'T1', asset_url: '/app/assets/a1',
    type: 'repair', type_label: 'Repair', title: 'Screen swap', notes: null,
    supplier_id: null, supplier_name: null, start_date: '2099-01-10', completion_date: null,
    days: 0, is_warranty: false, cost: null, status: 'open',
};
const done: MaintenanceRow = { ...open, status: 'completed', completion_date: '2099-01-14' };

type Options = { onError: (errors: Record<string, string>) => void };
const lastOptions = (fn: ReturnType<typeof vi.fn>): Options => fn.mock.calls[0].at(-1) as Options;

describe('MaintenanceRowActions errors', () => {
    beforeEach(() => {
        [post, del, notify.error].forEach((f) => f.mockClear());
        can.mockImplementation(() => true);
    });

    it('toasts the server message when completing fails validation', () => {
        render(<MaintenanceRowActions row={open} onEdit={vi.fn()} />);
        fireEvent.click(screen.getByRole('button', { name: 'Complete Screen swap' }));
        lastOptions(post).onError({ completion_date: 'A maintenance cannot be completed before its start date.' });
        expect(notify.error).toHaveBeenCalledWith('A maintenance cannot be completed before its start date.');
    });

    it('falls back to a generic message for complete, reopen and delete', async () => {
        const { unmount } = render(<><ConfirmProvider /><MaintenanceRowActions row={open} onEdit={vi.fn()} /></>);
        fireEvent.click(screen.getByRole('button', { name: 'Complete Screen swap' }));
        lastOptions(post).onError({});
        expect(notify.error).toHaveBeenLastCalledWith('Could not complete the maintenance.');
        fireEvent.click(screen.getByRole('button', { name: 'Delete Screen swap' }));
        const dialog = await screen.findByRole('alertdialog', { name: 'Delete this maintenance?' });
        fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
        await vi.waitFor(() => expect(del).toHaveBeenCalled());
        lastOptions(del).onError({});
        expect(notify.error).toHaveBeenLastCalledWith('Could not delete the maintenance.');
        unmount();

        post.mockClear();
        render(<MaintenanceRowActions row={done} onEdit={vi.fn()} />);
        fireEvent.click(screen.getByRole('button', { name: 'Reopen Screen swap' }));
        lastOptions(post).onError({});
        expect(notify.error).toHaveBeenLastCalledWith('Could not reopen the maintenance.');
    });

    it('deletes only after the question is confirmed', async () => {
        render(<><ConfirmProvider /><MaintenanceRowActions row={open} onEdit={vi.fn()} /></>);
        fireEvent.click(screen.getByRole('button', { name: 'Delete Screen swap' }));
        const dialog = await screen.findByRole('alertdialog', { name: 'Delete this maintenance?' });
        fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
        await vi.waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
        expect(del).not.toHaveBeenCalled();
    });
});

import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const router = vi.hoisted(() => ({ delete: vi.fn() }));
vi.mock('@inertiajs/react', () => ({ router }));

import { ConfirmProvider } from '@/hooks/use-confirm';
import { DeleteAction } from '../delete-action';

describe('DeleteAction', () => {
    it('sends nothing before the question is confirmed, then deletes the url', async () => {
        render(<><ConfirmProvider /><DeleteAction label="Delete" confirmTitle="Delete this license?" url="/app/licenses/5" /></>);
        fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
        const dialog = await screen.findByRole('alertdialog', { name: 'Delete this license?' });
        expect(router.delete).not.toHaveBeenCalled();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
        await vi.waitFor(() => expect(router.delete).toHaveBeenCalledWith('/app/licenses/5'));
    });

    it('sends nothing when the question is cancelled', async () => {
        router.delete.mockClear();
        render(<><ConfirmProvider /><DeleteAction label="Delete" confirmTitle="Delete this license?" url="/app/licenses/5" /></>);
        fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
        const dialog = await screen.findByRole('alertdialog');
        fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
        await vi.waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
        expect(router.delete).not.toHaveBeenCalled();
    });

    it('is drawn disabled with its reason and asks nothing when blocked', () => {
        router.delete.mockClear();
        render(<><ConfirmProvider /><DeleteAction label="Delete" confirmTitle="Delete this license?" url="/app/licenses/5" blockedReason="Check all seats in first." /></>);
        const button = screen.getByRole('button', { name: 'Delete' });
        expect(button).toBeDisabled();
        expect(button).toHaveAccessibleDescription('Check all seats in first.');
        fireEvent.click(button);
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
        expect(router.delete).not.toHaveBeenCalled();
    });

    it('hands a refusal to onError', async () => {
        router.delete.mockClear();
        const onError = vi.fn();
        render(<><ConfirmProvider /><DeleteAction label="Delete" confirmTitle="Delete this user?" url="/app/users/5" onError={onError} /></>);
        fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
        const dialog = await screen.findByRole('alertdialog');
        fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
        await vi.waitFor(() => expect(router.delete).toHaveBeenCalledWith('/app/users/5', { onError }));
    });
});

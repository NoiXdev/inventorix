import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { post, put } = vi.hoisted(() => ({ post: vi.fn(), put: vi.fn() }));
vi.mock('@inertiajs/react', async () => {
    const React = await vi.importActual<typeof import('react')>('react');
    return {
        // Stateful stand-in so the dialog's prefill and edits are observable.
        useForm: (initial: Record<string, unknown>) => {
            const [data, setDataState] = React.useState(initial);
            const setData = React.useCallback((a: string | Record<string, unknown>, v?: unknown) =>
                setDataState((d) => (typeof a === 'string' ? { ...d, [a]: v } : a)), []);
            return { data, setData, post, put, reset: vi.fn(), clearErrors: vi.fn(), processing: false, errors: {} };
        },
    };
});

import { MaintenanceDialog } from '../maintenance-dialog';
import type { MaintenanceRow } from '../types';

const row: MaintenanceRow = {
    id: 'm1', asset_id: 'a1', asset_name: 'Laptop', asset_tag: 'T1', asset_url: null,
    type: 'repair', type_label: 'Repair', title: 'Screen swap', notes: 'Cracked',
    supplier_id: 'gone', supplier_name: 'Deleted Supplier GmbH', start_date: '2025-01-10', completion_date: '2025-01-14',
    days: 4, is_warranty: true, cost: '149.90', status: 'completed',
};
const typeOptions = [{ value: 'repair', label: 'Repair' }, { value: 'upgrade', label: 'Upgrade' }];
const supplierOptions = [{ value: 's1', label: 'Acme Service' }];
const assetOptions = [{ value: 'a1', label: 'Laptop (T1)' }];

const renderDialog = (props: Partial<React.ComponentProps<typeof MaintenanceDialog>> = {}) => render(
    <MaintenanceDialog open onOpenChange={vi.fn()} editing={null} typeOptions={typeOptions} supplierOptions={supplierOptions} {...props} />,
);

describe('MaintenanceDialog', () => {
    beforeEach(() => { post.mockClear(); put.mockClear(); });

    it('prefills the form when editing', () => {
        renderDialog({ editing: row, assetId: 'a1' });
        expect(screen.getByText('Edit maintenance')).toBeInTheDocument();
        expect(screen.getByLabelText(/Title/)).toHaveValue('Screen swap');
        expect(screen.getByLabelText(/^Start date/)).toHaveValue('10/01/2025');
        expect(screen.getByLabelText(/^Start date/)).toHaveAttribute('aria-required', 'true');
        expect(screen.getByLabelText('Completion date')).toHaveValue('14/01/2025');
        expect(screen.getByLabelText('Cost')).toHaveValue(149.9);
        expect(screen.getByLabelText('Notes')).toHaveValue('Cracked');
        expect(screen.getByRole('checkbox', { name: 'Warranty' })).toBeChecked();
    });

    it('keeps a soft-deleted supplier of the row selectable', () => {
        renderDialog({ editing: row, assetId: 'a1' });
        const trigger = screen.getByLabelText('Supplier');
        expect(trigger).toHaveTextContent('Deleted Supplier GmbH');
        fireEvent.click(trigger);
        expect(screen.getAllByText('Deleted Supplier GmbH').length).toBeGreaterThan(1);
        expect(screen.getByText('Acme Service')).toBeInTheDocument();
    });

    it('shows the asset picker only without assetId and not when editing', () => {
        const { unmount } = renderDialog({ assetOptions });
        expect(document.getElementById('asset_id')).not.toBeNull();
        unmount();

        const { unmount: u2 } = renderDialog({ assetId: 'a1' });
        expect(document.getElementById('asset_id')).toBeNull();
        u2();

        renderDialog({ editing: row, assetOptions });
        expect(document.getElementById('asset_id')).toBeNull();
    });

    it('posts to /app/maintenances for a new maintenance', () => {
        renderDialog({ assetId: 'a1' });
        fireEvent.submit(screen.getByRole('button', { name: 'Save' }).closest('form')!);
        expect(post).toHaveBeenCalledWith('/app/maintenances', expect.anything());
        expect(put).not.toHaveBeenCalled();
    });

    it('puts to /app/maintenances/{id} when editing', () => {
        renderDialog({ editing: row, assetId: 'a1' });
        fireEvent.submit(screen.getByRole('button', { name: 'Save' }).closest('form')!);
        expect(put).toHaveBeenCalledWith('/app/maintenances/m1', expect.anything());
        expect(post).not.toHaveBeenCalled();
    });

    it('defaults the start date to the local date', () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(2026, 11, 8, 23, 30)); // late evening local time
        try {
            renderDialog({ assetId: 'a1' });
            expect(screen.getByLabelText(/^Start date/)).toHaveValue('08/12/2026');
            expect(screen.getByLabelText(/^Start date/)).toHaveAttribute('aria-required', 'true');
        } finally {
            vi.useRealTimers();
        }
    });
});

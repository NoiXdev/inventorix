import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { post, can } = vi.hoisted(() => ({ post: vi.fn(), can: vi.fn() }));
vi.mock('@inertiajs/react', async () => {
    const actual = await vi.importActual<object>('@inertiajs/react');
    return { ...actual, router: { post, delete: vi.fn() } };
});
vi.mock('@/hooks/use-can', () => ({ useCan: () => can }));

import { AssetMaintenances } from '../asset-maintenances';
import type { MaintenanceRow } from '@/components/maintenances/types';

const base: MaintenanceRow = {
    id: 'm1', asset_id: 'a1', asset_name: 'Laptop', asset_tag: 'T1', asset_url: '/app/assets/a1',
    type: 'repair', type_label: 'Repair', title: 'Screen swap', notes: null,
    supplier_id: 's1', supplier_name: 'Acme Service', start_date: '2025-01-10', completion_date: null,
    days: 4, is_warranty: true, cost: '149.90', status: 'open',
};
const done: MaintenanceRow = { ...base, id: 'm2', title: 'Battery', status: 'completed', completion_date: '2025-01-14', is_warranty: false, cost: null };
const typeOptions = [{ value: 'repair', label: 'Repair' }];
const supplierOptions = [{ value: 's1', label: 'Acme Service' }];

const renderIt = (rows: MaintenanceRow[], totalCost = '149.90') =>
    render(<AssetMaintenances assetId="a1" maintenances={rows} totalCost={totalCost} typeOptions={typeOptions} supplierOptions={supplierOptions} />);

describe('AssetMaintenances', () => {
    beforeEach(() => { post.mockClear(); can.mockImplementation(() => true); });

    it('renders the row details and the total cost', () => {
        renderIt([base]);
        expect(screen.getByText('Repair')).toBeInTheDocument();
        expect(screen.getByText('Screen swap')).toBeInTheDocument();
        expect(screen.getByText('Acme Service')).toBeInTheDocument();
        expect(screen.getByText('Start: 2025-01-10')).toBeInTheDocument();
        expect(screen.getByText('Days: 4')).toBeInTheDocument();
        expect(screen.getByText('Warranty')).toBeInTheDocument();
        expect(screen.getByText('Cost: 149.90')).toBeInTheDocument();
        expect(screen.getByText('Total cost: 149.90')).toBeInTheDocument();
    });

    it('labels the completion date and formats the total like the overview', () => {
        renderIt([done], '1234.5');
        expect(screen.getByText('Completed: 2025-01-14')).toBeInTheDocument();
        expect(screen.getByText(`Total cost: ${new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(1234.5)}`)).toBeInTheDocument();
    });

    it('hides actions without permissions', () => {
        can.mockImplementation((p: string) => p === 'maintenances.view');
        renderIt([base, done]);
        expect(screen.queryByRole('button', { name: 'Add maintenance' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /^Edit/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Complete/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Reopen/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /^Delete/ })).not.toBeInTheDocument();
    });

    it('shows delete only with maintenances.delete', () => {
        can.mockImplementation((p: string) => p === 'maintenances.delete');
        renderIt([base]);
        expect(screen.getByRole('button', { name: /^Delete/ })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /^Edit/ })).not.toBeInTheDocument();
    });

    it('completes an open row and offers reopen on a completed row', () => {
        renderIt([base, done]);
        fireEvent.click(screen.getByRole('button', { name: 'Complete Screen swap' }));
        expect(post).toHaveBeenCalledWith('/app/maintenances/m1/complete', {}, expect.anything());
        expect(screen.getByRole('button', { name: 'Reopen Battery' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Reopen Screen swap' })).not.toBeInTheDocument();
    });

    it('opens the dialog from Add maintenance', () => {
        renderIt([]);
        fireEvent.click(screen.getByRole('button', { name: 'Add maintenance' }));
        expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('shows an empty state', () => {
        renderIt([], '0.00');
        expect(screen.getByText('No maintenances.')).toBeInTheDocument();
    });
});

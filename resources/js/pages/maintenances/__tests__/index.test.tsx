import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({ url: '/app/maintenances', props: {} as Record<string, unknown> }));
const router = vi.hoisted(() => ({ reload: vi.fn(), post: vi.fn(), delete: vi.fn(), get: vi.fn() }));
vi.mock('@inertiajs/react', () => ({
    usePage: () => page,
    useForm: (initial: Record<string, unknown>) => ({ data: initial, setData: vi.fn(), post: vi.fn(), put: vi.fn(), reset: vi.fn(), clearErrors: vi.fn(), processing: false, errors: {} }),
    Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a>,
    router,
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, actions, children }: { title: string; actions?: React.ReactNode; children: React.ReactNode }) => (
        <div><h1>{title}</h1>{actions}{children}</div>
    ),
}));

import MaintenancesIndex from '../index';
import type { MaintenanceRow } from '@/components/maintenances/types';

const setCan = (can: Record<string, boolean>) => { page.props = { auth: { user: null, can } }; };
const open: MaintenanceRow = {
    id: 'm1', asset_id: 'a1', asset_name: 'Laptop', asset_tag: 'T1', asset_url: '/app/assets/a1',
    type: 'repair', type_label: 'Repair', title: 'Screen swap', notes: null,
    supplier_id: 's1', supplier_name: 'Acme Service', start_date: '2025-01-10', completion_date: null,
    days: 4, is_warranty: true, cost: '149.90', status: 'open',
};
const done: MaintenanceRow = { ...open, id: 'm2', asset_name: 'Phone', asset_tag: null, asset_url: null, title: 'Battery', status: 'completed', completion_date: '2025-01-14', is_warranty: false, cost: null };
const meta = { current_page: 1, last_page: 1, per_page: 15, total: 2 };
const filterOptions = { types: [{ value: 'repair', label: 'Repair' }], suppliers: [{ value: 's1', label: 'Acme Service' }] };

const renderIt = (extra: Record<string, unknown> = {}) => render(
    <MaintenancesIndex maintenances={{ data: [open, done], meta }} totalCost="200.00" filterOptions={filterOptions}
        maintenanceTypeOptions={filterOptions.types} supplierOptions={filterOptions.suppliers} {...extra} />,
);

describe('Maintenances overview', () => {
    beforeEach(() => { setCan({ 'maintenances.view': true }); Object.values(router).forEach((f) => f.mockClear()); });

    it('shows the total cost of all filtered rows and the rows', () => {
        renderIt();
        expect(screen.getAllByRole('heading', { level: 1, name: 'Maintenances' })).toHaveLength(1);
        expect(screen.getByText('Total cost: 200.00')).toBeInTheDocument();
        expect(screen.getByText('Screen swap')).toBeInTheDocument();
        expect(screen.getAllByText('Acme Service').length).toBeGreaterThan(0);
    });

    it('formats the total cost with the shared money formatter', () => {
        renderIt({ totalCost: '1234.5' });
        expect(screen.getByText(`Total cost: ${new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(1234.5)}`)).toBeInTheDocument();
    });

    it('links the asset only when asset_url is set', () => {
        renderIt();
        expect(screen.getByRole('link', { name: /Laptop/ })).toHaveAttribute('href', '/app/assets/a1');
        expect(screen.getByText('Phone')).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: /Phone/ })).not.toBeInTheDocument();
    });

    it('offers New maintenance only with maintenances.create and loads the asset options on click', () => {
        const { unmount } = renderIt();
        expect(screen.queryByRole('button', { name: 'New maintenance' })).not.toBeInTheDocument();
        unmount();

        setCan({ 'maintenances.view': true, 'maintenances.create': true });
        renderIt({ assetOptions: null });
        fireEvent.click(screen.getByRole('button', { name: 'New maintenance' }));
        expect(router.reload).toHaveBeenCalledWith({ only: ['assetOptions'] });
        expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('does not reload the asset options when they are already there', () => {
        setCan({ 'maintenances.view': true, 'maintenances.create': true });
        renderIt({ assetOptions: [{ value: 'a1', label: 'Laptop' }] });
        fireEvent.click(screen.getByRole('button', { name: 'New maintenance' }));
        expect(router.reload).not.toHaveBeenCalled();
    });

    it('shows row actions per permission', () => {
        renderIt();
        expect(screen.queryByRole('button', { name: /^Edit/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /^Complete/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /^Reopen/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /^Delete/ })).not.toBeInTheDocument();
    });

    it('offers complete on open rows, reopen on completed rows, edit and delete', () => {
        setCan({ 'maintenances.view': true, 'maintenances.edit': true, 'maintenances.delete': true });
        renderIt();
        expect(screen.getByRole('button', { name: 'Complete Screen swap' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Reopen Screen swap' })).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Reopen Battery' })).toBeInTheDocument();
        expect(screen.getAllByRole('button', { name: /^Edit/ })).toHaveLength(2);
        expect(screen.getAllByRole('button', { name: /^Delete/ })).toHaveLength(2);
        fireEvent.click(screen.getByRole('button', { name: 'Complete Screen swap' }));
        expect(router.post).toHaveBeenCalledWith('/app/maintenances/m1/complete', {}, expect.anything());
    });

    it('opens the edit dialog without an asset picker', () => {
        setCan({ 'maintenances.view': true, 'maintenances.edit': true, 'maintenances.create': true });
        renderIt({ assetOptions: [{ value: 'a1', label: 'Laptop' }] });
        fireEvent.click(screen.getByRole('button', { name: 'Edit Screen swap' }));
        expect(screen.getByRole('dialog')).toBeInTheDocument();
        expect(document.getElementById('asset_id')).toBeNull();
    });

    it('sets a start date filter from a typed DD/MM/YYYY date as YYYY-MM-DD', () => {
        window.history.replaceState({}, '', '/app/maintenances');
        renderIt();
        const input = screen.getByLabelText('Start from');
        fireEvent.change(input, { target: { value: '05/03/2026' } });
        fireEvent.blur(input);
        expect(decodeURIComponent(router.get.mock.calls.at(-1)![0] as string)).toContain('filter[start_from]=2026-03-05');
    });

    it('clears the start date filters with Reset filters and shows them as pills', () => {
        window.history.replaceState({}, '', '/app/maintenances?filter[start_from]=2025-01-01&filter[start_to]=2025-02-01');
        renderIt();
        expect(screen.getByLabelText('Start from')).toHaveValue('01/01/2025');
        expect(screen.getByRole('button', { name: 'Remove filter Start from: 01/01/2025' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Remove filter Start to: 01/02/2025' })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Reset filters' }));
        const url = decodeURIComponent(router.get.mock.calls.at(-1)![0] as string);
        expect(url).not.toContain('filter[start_from]');
        expect(url).not.toContain('filter[start_to]');
        window.history.replaceState({}, '', '/app/maintenances');
    });
});

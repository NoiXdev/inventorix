import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/layouts/app-layout', () => ({
    default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('@inertiajs/react', () => ({
    router: { visit: vi.fn() },
    usePage: () => ({ url: '/app', props: {} }),
    Link: ({ children, href, ...rest }: any) => <a href={href} {...rest}>{children}</a>,
}));

let granted: string[] = [];
vi.mock('@/hooks/use-can', () => ({ useCan: () => (permission: string) => granted.includes(permission) }));

import Dashboard from '../dashboard';

/** A stat tile is a one-pair list: its label and its value. */
const tile = (label: string) => screen.getByText(label, { selector: 'dt, dt *' }).closest('dl');

const base = {
    stats: { assets: 42 },
    warranty: { expired: 3, soon_30: 5, soon_90: 9 },
    latestDocuments: [{ id: 'd1', title: 'Invoice', category_label: 'Rechnung', attached_to: 'Asset', uploaded_by: 'Ada', created_at: '01.01.2025 10:00', url: 'http://x/open/d1' }],
    openMaintenances: [{ id: "m1", type_label: "Repair", start_date: "02.01.2025", title: 'Broken screen', model: 'X1', serial: 'SN1', days_open: 4, asset_url: '/app/assets/a1' }],
    warrantyExpiring: [{ id: 'a1', assignee: 'Bob', model: 'X1', serial: 'SN1', warranty_end: '10.02.2025', days_left: 20, asset_url: '/app/assets/a1' }],
};

describe('Dashboard', () => {
    beforeEach(() => { granted = ['assets.view', 'assets.audit', 'handovers.create']; });

    it('shows due and overdue counts linking to the filtered asset list', () => {
        render(<Dashboard due={{ checkin_overdue: 4, checkin_due: 6, audit_overdue: 7, audit_due: 8 }} />);
        expect(screen.getByRole('link', { name: /^Check-ins overdue, 4/ })).toHaveAttribute('href', '/app/assets?filter[due]=checkin_overdue');
        expect(screen.getByRole('link', { name: /^Audits due soon, 8/ })).toHaveAttribute('href', '/app/assets?filter[due]=audit_due');
        expect(screen.getByRole('link', { name: /^Audits overdue, 7/ })).toHaveAttribute('href', '/app/assets?filter[due]=audit_overdue');
    });

    it('renders the assets stat and warranty buckets', () => {
        render(<Dashboard {...base} />);
        expect(tile('Assets')).toHaveTextContent('42');
        expect(tile('Warranty expired')).toHaveTextContent('3');
        expect(tile('Expiring ≤ 30 days')).toHaveTextContent('5');
        expect(tile('Expiring ≤ 90 days')).toHaveTextContent('9');
    });

    it('has one page heading', () => {
        render(<Dashboard {...base} />);
        expect(screen.getAllByRole('heading', { name: 'Dashboard' })).toHaveLength(1);
    });

    it('renders a row in each mini-table', () => {
        render(<Dashboard {...base} />);
        expect(screen.getByText('Invoice')).toBeInTheDocument();
        expect(screen.getByText('Broken screen')).toBeInTheDocument();
        expect(screen.getByText('Bob')).toBeInTheDocument();

        const docLink = screen.getByRole('link', { name: 'Invoice' });
        expect(docLink.getAttribute('href')).toBe('http://x/open/d1');
        expect(docLink.getAttribute('target')).toBe('_blank');
        expect(docLink.getAttribute('rel')).toBe('noreferrer');

        const maintenanceLink = screen.getByRole('link', { name: 'Broken screen' });
        expect(maintenanceLink.getAttribute('href')).toBe('/app/assets/a1');

        const warrantyLink = screen.getByRole('link', { name: 'Bob' });
        expect(warrantyLink.getAttribute('href')).toBe('/app/assets/a1');
    });

    it('renders the row for assets without a status in the meter list', () => {
        render(<Dashboard assetsByStatus={[{ id: 'none', name: 'No status', type: 'none', count: 2 }]} />);
        expect(screen.getByRole('region', { name: 'Assets by status' })).toHaveTextContent('No status');
    });

    it('draws no block grid when no block is present', () => {
        const { container } = render(<Dashboard stats={{ assets: 1 }} />);
        expect(container.querySelector('.lg\\:grid-cols-2')).toBeNull();
    });

    it('shows a maintenance without an asset as plain text', () => {
        render(<Dashboard openMaintenances={[{ ...base.openMaintenances[0], asset_url: null }]} />);
        expect(screen.getByText('Broken screen')).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Broken screen' })).not.toBeInTheDocument();
    });

    it('draws each panel as a region named by its title', () => {
        render(<Dashboard {...base} />);
        expect(screen.getByRole('region', { name: 'Open maintenances' })).toHaveTextContent('Broken screen');
        expect(screen.getByRole('region', { name: 'Latest documents' })).toHaveTextContent('Invoice');
        expect(screen.getByRole('region', { name: 'Warranty expiring' })).toHaveTextContent('Bob');
    });

    it('shows empty states when lists are empty', () => {
        render(<Dashboard {...base} latestDocuments={[]} openMaintenances={[]} warrantyExpiring={[]} />);
        expect(screen.getAllByText(/nothing|none|no /i).length).toBeGreaterThan(0);
    });

    it('renders without the asset widgets when assets.view is missing', () => {
        render(<Dashboard openMaintenances={base.openMaintenances} />);
        expect(screen.queryByText('Assets')).not.toBeInTheDocument();
        expect(screen.queryByText('Warranty expired')).not.toBeInTheDocument();
        expect(screen.queryByText('Latest documents')).not.toBeInTheDocument();
        expect(screen.queryByText('Warranty expiring')).not.toBeInTheDocument();
        expect(screen.getByText('Broken screen')).toBeInTheDocument();
    });

    it('renders without the maintenances panel when maintenances.view is missing', () => {
        const { openMaintenances, ...rest } = base;
        void openMaintenances;
        render(<Dashboard {...rest} />);
        expect(screen.queryByText('Open maintenances')).not.toBeInTheDocument();
        expect(screen.getByText('42')).toBeInTheDocument();
    });

    it('renders an empty state under the head when no widget is available', () => {
        granted = [];
        render(<Dashboard />);
        expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument();
        expect(screen.getByText(/nothing to show/i)).toBeInTheDocument();
    });

    it('draws the head with the eyebrow and both actions', () => {
        render(<Dashboard {...base} />);
        expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument();
        expect(screen.getByText('Overview')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Start audit' })).toHaveAttribute('href', '/app/assets/audit');
        expect(screen.getByRole('link', { name: 'Issue asset' })).toHaveAttribute('href', '/app/handovers/create');
    });

    it('hides the actions the user may not use', () => {
        granted = ['handovers.create'];
        const { unmount } = render(<Dashboard {...base} />);
        expect(screen.getByRole('link', { name: 'Issue asset' })).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Start audit' })).not.toBeInTheDocument();
        unmount();

        granted = [];
        render(<Dashboard {...base} />);
        expect(screen.queryByRole('link', { name: 'Issue asset' })).not.toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Start audit' })).not.toBeInTheDocument();
    });

    it('needs both assets.audit and assets.view for Start audit', () => {
        granted = ['assets.audit'];
        const { unmount } = render(<Dashboard {...base} />);
        expect(screen.queryByRole('link', { name: 'Start audit' })).not.toBeInTheDocument();
        unmount();

        granted = ['assets.view'];
        render(<Dashboard {...base} />);
        expect(screen.queryByRole('link', { name: 'Start audit' })).not.toBeInTheDocument();
    });

    it('edges only the due tiles above zero', () => {
        const { container } = render(<Dashboard stats={{ assets: 42 }} due={{ checkin_overdue: 4, checkin_due: 0, audit_overdue: 0, audit_due: 8 }} />);
        const edged = (label: string) => (screen.getByText(label).closest('[data-due]'));
        expect(edged('Check-ins overdue')).toHaveAttribute('data-due', 'overdue');
        expect(edged('Check-ins overdue')).toHaveClass('shadow-[inset_3px_0_0_var(--destructive)]');
        expect(edged('Audits due soon')).toHaveAttribute('data-due', 'due');
        expect(edged('Audits due soon')).toHaveClass('shadow-[inset_3px_0_0_var(--warning)]');
        expect(edged('Check-ins due soon')).toBeNull();
        expect(edged('Audits overdue')).toBeNull();
        expect(edged('Assets')).toBeNull();
        expect(container.querySelectorAll('[data-due]')).toHaveLength(2);
    });

    it('never edges the check-ins due soon', () => {
        render(<Dashboard due={{ checkin_overdue: 0, checkin_due: 5, audit_overdue: 0, audit_due: 0 }} />);
        expect(screen.getByText('Check-ins due soon').closest('[data-due]')).toBeNull();
    });

    it('draws the assets by status bars', () => {
        render(<Dashboard assetsByStatus={[
            { id: 's1', name: 'Ready', type: 'deployable', count: 7 },
            { id: 's2', name: 'In repair', type: 'undeployable', count: 2 },
        ]} />);
        const region = screen.getByRole('region', { name: 'Assets by status' });
        expect(region).toHaveTextContent('Ready');
        expect(region).toHaveTextContent('In repair');
        expect(region).toHaveTextContent('7');
        expect(region).toHaveTextContent('2');
    });

    it('says so when no asset has a status', () => {
        render(<Dashboard assetsByStatus={[]} />);
        expect(screen.getByRole('region', { name: 'Assets by status' })).toHaveTextContent('No assets yet.');
    });

    it('omits the assets by status block when the prop is absent', () => {
        render(<Dashboard {...base} />);
        expect(screen.queryByRole('region', { name: 'Assets by status' })).not.toBeInTheDocument();
    });
});

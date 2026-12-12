import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, children }: { title: string; children: React.ReactNode }) => <div><h1>{title}</h1>{children}</div>,
}));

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

    it('has one page heading, from the layout', () => {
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

    it('renders an empty state when no widget is available', () => {
        render(<Dashboard />);
        expect(screen.getByText(/nothing to show/i)).toBeInTheDocument();
    });
});

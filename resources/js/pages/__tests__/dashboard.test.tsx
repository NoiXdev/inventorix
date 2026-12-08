import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/layouts/app-layout', () => ({ default: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));

import Dashboard from '../dashboard';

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
        expect(screen.getByText('Check-ins overdue').closest('a')).toHaveAttribute('href', '/app/assets?filter[due]=checkin_overdue');
        expect(screen.getByText('Audits due soon').closest('a')).toHaveAttribute('href', '/app/assets?filter[due]=audit_due');
        expect(screen.getByText('7')).toBeInTheDocument();
    });

    it('renders the assets stat and warranty buckets', () => {
        render(<Dashboard {...base} />);
        expect(screen.getByText('42')).toBeInTheDocument();
        expect(screen.getByText('3')).toBeInTheDocument();
        expect(screen.getByText('5')).toBeInTheDocument();
        expect(screen.getByText('9')).toBeInTheDocument();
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

    it('shows empty states when lists are empty', () => {
        render(<Dashboard {...base} latestDocuments={[]} openMaintenances={[]} warrantyExpiring={[]} />);
        expect(screen.getAllByText(/nothing|none|no /i).length).toBeGreaterThan(0);
    });

    it('renders without the asset widgets when assets.view is missing', () => {
        render(<Dashboard openMaintenances={base.openMaintenances} />);
        expect(screen.queryByText('Assets')).not.toBeInTheDocument();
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

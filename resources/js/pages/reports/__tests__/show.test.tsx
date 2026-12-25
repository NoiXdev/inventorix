// resources/js/pages/reports/__tests__/show.test.tsx
import { render, screen, fireEvent, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const get = vi.fn();
vi.mock('@inertiajs/react', () => ({
    router: { get: (...a: unknown[]) => get(...a) },
    usePage: () => ({ url: '/app/reports/guarantee_status', props: {} }),
    Link: ({ children, href, ...rest }: any) => <a href={href} {...rest}>{children}</a>,
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, pageHeader = true, children }: { title: string; pageHeader?: boolean; children: React.ReactNode }) => (
        <div>{pageHeader && <h1>{title}</h1>}{children}</div>
    ),
}));

import ReportShow from '../show';

const base = {
    meta: { key: 'guarantee_status', label: 'Garantie', description: 'Warranty overview' },
    filterConfig: [
        { key: 'status', type: 'multiselect' as const, label: 'Status', options: [{ value: 'expired', label: 'Abgelaufen' }] },
        { key: 'min', type: 'number' as const, label: 'Min', default: 3 },
    ],
    filters: {},
    columns: [{ key: 'owner', label: 'Owner' }, { key: 'buy_price', label: 'Preis' }],
    rows: [['Alice', 100]],
    filterSummary: '',
    pagination: { current_page: 1, last_page: 1, per_page: 25, total: 1 },
};

describe('ReportShow', () => {
    it('puts the title and the exports in the page header, once', () => {
        render(<ReportShow {...base} />);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByRole('link', { name: 'PDF' })).toHaveAttribute('href', expect.stringMatching(/^\/app\/reports\/guarantee_status\/pdf\?/));
        expect(screen.getByRole('link', { name: 'Excel' })).toHaveAttribute('href', expect.stringContaining('format=xlsx'));
        expect(screen.getByRole('link', { name: 'CSV' })).toHaveAttribute('href', expect.stringContaining('format=csv'));
        expect(screen.getByRole('link', { name: 'Reports' })).toHaveAttribute('href', '/app/reports');
    });

    it('shows the report description inside the card', () => {
        const { container } = render(<ReportShow {...base} />);
        const card = container.querySelector('[data-slot="page-card"]') as HTMLElement;
        expect(within(card).getByText('Warranty overview')).toBeInTheDocument();
    });

    it('renders columns and a data row', () => {
        render(<ReportShow {...base} />);
        expect(screen.getByRole('columnheader', { name: 'Owner' })).toBeInTheDocument();
        expect(screen.getByRole('cell', { name: 'Alice' })).toBeInTheDocument();
        expect(screen.getByText('Alice')).toBeInTheDocument();
    });

    it('Apply pushes the selected filters to the URL', () => {
        get.mockClear();
        render(<ReportShow {...base} />);
        fireEvent.click(screen.getByLabelText('Status'));      // open the multiselect
        fireEvent.click(screen.getByRole('option', { name: /Abgelaufen/ }));
        fireEvent.click(screen.getByText('Apply'));
        expect(get).toHaveBeenCalledWith('/app/reports/guarantee_status',
            { filters: { status: ['expired'], min: '3' } },
            expect.objectContaining({ preserveScroll: true }));
    });

    it('pages through the results', () => {
        get.mockClear();
        render(<ReportShow {...base} pagination={{ current_page: 1, last_page: 3, per_page: 25, total: 60 }} />);
        expect(screen.getByRole('button', { name: /per page/i })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
        expect(get).toHaveBeenCalledWith('/app/reports/guarantee_status', expect.objectContaining({ page: 2, per_page: 25 }), expect.anything());
    });

    it('renders a totals row when totals present', () => {
        render(<ReportShow {...base} totals={{ buy_price: 100 }} />);
        expect(screen.getByText('Σ')).toBeInTheDocument();
    });

    it('shows an empty state with no rows', () => {
        render(<ReportShow {...base} rows={[]} />);
        expect(screen.getByText('No data for the selected filters.')).toBeInTheDocument();
    });

    it('labels show-all as 100 per page (the server cap) and requests per_page=100', async () => {
        get.mockClear();
        render(<ReportShow {...base} pagination={{ current_page: 1, last_page: 3, per_page: 25, total: 260 }} />);
        fireEvent.pointerDown(screen.getByRole('button', { name: /per page/i }), { button: 0, ctrlKey: false, pointerType: 'mouse' });
        const item = await screen.findByRole('menuitemradio', { name: /Show 100 per page/ });
        expect(screen.queryByText(/500/)).not.toBeInTheDocument();
        fireEvent.click(item);
        const dialog = await screen.findByRole('dialog');
        expect(dialog).toHaveTextContent('100');
        expect(dialog).not.toHaveTextContent('500');
        fireEvent.click(within(dialog).getByRole('button', { name: 'Load all' }));
        await vi.waitFor(() => expect(get).toHaveBeenCalledWith('/app/reports/guarantee_status', expect.objectContaining({ per_page: 100 }), expect.anything()));
    });
});

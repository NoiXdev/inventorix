import { render, screen, fireEvent, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({ url: '/app/assets/a1', props: { auth: { user: null, can: {} } } as Record<string, unknown> }));
vi.mock('@inertiajs/react', () => ({
    usePage: () => page,
    useForm: (initial: Record<string, unknown>) => ({ data: initial, setData: vi.fn(), post: vi.fn(), put: vi.fn(), reset: vi.fn(), processing: false, errors: {} }),
    Link: ({ href, children, ...rest }: any) => <a href={href} {...rest}>{children}</a>,
    router: { reload: vi.fn(), get: vi.fn(), visit: vi.fn(), delete: vi.fn(), post: vi.fn() },
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, badges, actions, children }: { title: string; badges?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode }) => (
        <div><h1>{title}</h1>{badges}{actions}{children}</div>
    ),
}));

// The print dialog draws a canvas preview, which happy-dom cannot render.
vi.mock('@/plugins/qr-print/layout', () => ({ composeLabel: vi.fn().mockResolvedValue({ width: 1, height: 1, data: new Uint8ClampedArray(4) }) }));

import ShowAsset from '../show';

const asset = {
    id: 'a1', name: 'Laptop', asset_tag: 'INV-7', status: { id: 's1', name: 'Ready', type: 'deployable' }, category_name: 'Notebooks',
    manufacturer_name: 'Lenovo', model_name: 'X1', assignee: { type: 'user' as const, name: 'Ada Lovelace', url: '/app/users/u1' },
    location_name: 'Berlin', rtd_location_name: null, supplier_name: null, serial: 'SN-1', purchase_date: null, purchase_cost: null,
    order_number: null, warranty_months: null, warranty_end: null, asset_eol_date: null, eol_explicit: false, depreciate: null, physical: true,
    requestable: false, byod: null, archived: true, notes: 'Line one\nLine two', image_url: null, last_checkout: null, last_checkin: null, expected_checkin: null,
    last_audit_date: null, next_audit_date: null, checkout_counter: 3, checkin_counter: 2, requests_counter: 0, tags: ['mobile'],
    created_at: '2025-01-01 09:00:00', updated_at: null,
};
const history = [
    { id: 2, event: 'checked_out', event_label: 'Checked out', causer_name: 'Cara Causer', created_at: '2025-02-01 10:00:00', changes: [], note: 'For the trip' },
    { id: 1, event: 'created', event_label: 'Created', causer_name: 'System', created_at: '2025-01-01 09:00:00', changes: [] },
];
const props = {
    asset, attachments: [], attachmentCategoryOptions: [], history, checkoutBlocker: null,
    customFields: [
        { name: 'RAM', value: '16 GB', encrypted: false }, { name: 'PIN', value: '1234', encrypted: true },
        { name: 'Remarks', value: 'A very long remark that goes on well past one line of the card and keeps going without a break', encrypted: false },
    ],
    licenses: [], accessories: [], components: [],
};

/** The value (`dd`) of a fact by its label (`dt`). */
const fact = (label: string) => screen.getByText(label, { selector: 'dt' }).nextElementSibling as HTMLElement;

describe('ShowAsset detail layout', () => {
    it('shows the record\'s main fields beside the tabs, with its status and archived badges', () => {
        render(<ShowAsset {...props} />);
        expect(screen.getByRole('heading', { level: 1, name: 'Laptop' })).toBeInTheDocument();
        expect(screen.getByText('Archived')).toBeInTheDocument();

        const layout = document.querySelector('[data-slot="detail-layout"]') as HTMLElement;
        expect(layout).not.toBeNull();
        expect(within(layout).getByText('Ready')).toBeInTheDocument();
        expect(within(fact('Asset tag')).getByText('INV-7')).toBeInTheDocument();
        expect(within(fact('Assigned to')).getByRole('link', { name: 'Ada Lovelace' })).toHaveAttribute('href', '/app/users/u1');
        expect(within(fact('Location')).getByText('Berlin')).toBeInTheDocument();
    });

    it('shows the general facts, notes and custom fields in the General tab', () => {
        render(<ShowAsset {...props} />);
        expect(screen.getByRole('tablist', { name: 'Asset sections' })).toBeInTheDocument();
        expect(within(fact('Model')).getByText('X1')).toBeInTheDocument();
        expect(within(fact('Checkouts')).getByText('3')).toBeInTheDocument();
        expect(within(fact('Tags')).getByText('mobile')).toBeInTheDocument();
        expect(fact('Notes')).toHaveTextContent('Line one Line two');
        expect(within(fact('PIN')).getByLabelText('Encrypted')).toBeInTheDocument();
        expect(fact('Purchase date')).toHaveTextContent('Not set');
        const remarks = within(fact('Remarks')).getByText(/A very long remark/);
        expect(remarks.textContent).toBe('A very long remark that goes on well past one line of the card and keeps going without a break');
        expect(remarks).toHaveClass('whitespace-pre-line');
        expect(remarks).not.toHaveClass('truncate');
    });

    it('shows a count on each tab, 0 included', () => {
        render(<ShowAsset {...props} />);
        expect(screen.getByRole('tab', { name: 'Licenses (0)' })).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: 'Accessories (0)' })).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: 'Components (0)' })).toBeInTheDocument();
    });

    it('renders the history as a timeline', () => {
        render(<ShowAsset {...props} />);
        const tab = screen.getByRole('tab', { name: 'History' });
        fireEvent.mouseDown(tab);
        fireEvent.click(tab);
        const list = screen.getByRole('list', { name: 'History' });
        const entries = within(list).getAllByRole('listitem');
        expect(entries).toHaveLength(2);
        expect(within(entries[0]).getByText('Checked out')).toBeInTheDocument();
        expect(within(entries[0]).getByText('Cara Causer')).toBeInTheDocument();
        expect(within(entries[0]).getByText('For the trip')).toBeInTheDocument();
        expect(within(entries[1]).getByText('System')).toBeInTheDocument();
    });
});

describe('Asset QR card', () => {
    it('shows the label QR code with the asset id below the summary and opens the print dialog', () => {
        render(<ShowAsset {...(props as any)} />);
        const card = screen.getByRole('region', { name: 'QR code' });
        const qr = within(card).getByRole('img', { name: 'QR code for a1' });
        expect(qr.querySelectorAll('rect').length).toBeGreaterThan(10);
        expect(within(card).getByText('a1')).toBeInTheDocument();
        fireEvent.click(within(card).getByRole('button', { name: 'Print label' }));
        expect(screen.getByRole('dialog', { name: 'Print QR (1)' })).toBeInTheDocument();
    });
});

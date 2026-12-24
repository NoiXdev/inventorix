import { render, screen, fireEvent, within, act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { formatDate } from '@/lib/format';

const page = vi.hoisted(() => ({ url: '/app/assets/a1', props: { auth: { user: null, can: {} } } as Record<string, unknown> }));
vi.mock('@inertiajs/react', () => ({
    usePage: () => page,
    useForm: (initial: Record<string, unknown>) => ({ data: initial, setData: vi.fn(), post: vi.fn(), put: vi.fn(), reset: vi.fn(), processing: false, errors: {} }),
    Link: ({ href, children, ...rest }: any) => <a href={href} {...rest}>{children}</a>,
    router: { reload: vi.fn(), get: vi.fn(), visit: vi.fn(), delete: vi.fn(), post: vi.fn(), replace: vi.fn() },
}));
// Like the real layout, the stand-in draws its own heading only while the page keeps the layout's header.
vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, badges, actions, pageHeader = true, children }: { title: string; badges?: React.ReactNode; actions?: React.ReactNode; pageHeader?: boolean; children: React.ReactNode }) => (
        <div>{pageHeader && <><h1>{title}</h1>{badges}{actions}</>}{children}</div>
    ),
}));

// The print dialog draws a canvas preview, which happy-dom cannot render.
vi.mock('@/plugins/qr-print/layout', () => ({ composeLabel: vi.fn().mockResolvedValue({ width: 1, height: 1, data: new Uint8ClampedArray(4) }) }));

import ShowAsset from '../show';

const asset = {
    id: 'a1', name: 'Work Laptop', asset_tag: 'INV-7', status: { id: 's1', name: 'Ready', type: 'deployable' }, category_name: 'Notebooks',
    manufacturer_name: 'Lenovo', model_name: 'X1', assignee: { type: 'user' as const, name: 'Ada Lovelace', url: '/app/users/u1' },
    location_name: 'Berlin', rtd_location_name: 'Store', supplier_name: 'Acme Supply', serial: 'SN-1', purchase_date: null, purchase_cost: null,
    order_number: 'PO-9', warranty_months: null, warranty_end: null, asset_eol_date: null, eol_explicit: false, depreciate: null, physical: true,
    requestable: false, byod: null, archived: true, notes: 'Line one\nLine two', image_url: null,
    last_checkout: '2025-02-01 10:00:00', last_checkin: null, expected_checkin: '2025-03-01',
    last_audit_date: null, next_audit_date: null, checkout_counter: 3, checkin_counter: 2, requests_counter: 0, tags: ['mobile'],
    created_at: '2025-01-01 09:00:00', updated_at: null,
};
const history = [
    { id: 4, event: 'declined', event_label: 'Declined', causer_name: 'Bob Decliner', created_at: '2025-02-03 10:00:00', changes: [] },
    { id: 3, event: 'accepted', event_label: 'Accepted', causer_name: 'Ada Lovelace', created_at: '2025-02-02 10:00:00', changes: [] },
    { id: 2, event: 'checked_out', event_label: 'Checked out', causer_name: 'Cara Causer', created_at: '2025-02-01 10:00:00', changes: [], note: 'For the trip' },
    { id: 1, event: 'created', event_label: 'Created', causer_name: 'System', created_at: '2025-01-01 09:00:00', changes: [] },
];
const signalWindows = { audit: 14, checkin: 7, warranty: 90 };
const props = {
    asset, attachments: [], attachmentCategoryOptions: [], history, checkoutBlocker: null, signalWindows,
    customFields: [
        { name: 'RAM', value: '16 GB', encrypted: false }, { name: 'PIN', value: '1234', encrypted: true },
        { name: 'Remarks', value: 'A very long remark that goes on well past one line of the card and keeps going without a break', encrypted: false },
    ],
    licenses: [], accessories: [], components: [],
};
type Props = React.ComponentProps<typeof ShowAsset>;
const withAsset = (patch: Record<string, unknown>): Props => ({ ...props, asset: { ...asset, ...patch } } as Props);

const setCan = (can: Record<string, boolean>) => { page.props = { auth: { user: null, can } }; };

/** The value (`dd`) of a fact by its label (`dt`). */
const fact = (label: string, root: HTMLElement = document.body) =>
    within(root).getByText(label, { selector: 'dt' }).nextElementSibling as HTMLElement;
const head = () => document.querySelector('[data-slot="page-head-root"]') as HTMLElement;
const band = () => document.querySelector('[data-slot="status-band"]') as HTMLElement;
const avatar = () => within(head()).getByTestId('record-avatar');
const group = (title: string) => screen.getByRole('heading', { level: 2, name: title }).closest('[data-slot="overview-group"]') as HTMLElement;
const openTab = (tab: HTMLElement) => { fireEvent.mouseDown(tab); fireEvent.click(tab); };
const activity = () => screen.getByRole('tablist', { name: 'Activity' });

describe('ShowAsset head', () => {
    beforeEach(() => setCan({}));

    it('shows the title, status and archived badges in the head', () => {
        render(<ShowAsset {...withAsset({ accepted: 'accepted' })} />);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(within(head()).getByRole('heading', { level: 1, name: 'Work Laptop' })).toBeInTheDocument();
        expect(within(head()).getByText('Ready')).toBeInTheDocument();
        expect(within(head()).getByText('Archived')).toBeInTheDocument();
        // An accepted handover changes nothing about what to do next, so it earns no badge.
        expect(within(head()).queryByText('Accepted')).not.toBeInTheDocument();
        expect(avatar()).toHaveTextContent('WL');
        expect(within(head()).getByRole('link', { name: 'Assets · INV-7' })).toHaveAttribute('href', '/app/assets');
        // The side column is gone.
        expect(document.querySelector('[data-slot="detail-layout"]')).toBeNull();
        expect(screen.queryByRole('region', { name: 'QR code' })).not.toBeInTheDocument();
    });

    it('shows the acceptance badge while it is pending or declined', () => {
        const { unmount } = render(<ShowAsset {...withAsset({ accepted: 'pending' })} />);
        expect(within(head()).getByText('Pending')).toBeInTheDocument();
        unmount();
        render(<ShowAsset {...withAsset({ accepted: 'declined' })} />);
        expect(within(head()).getByText('Declined')).toBeInTheDocument();
    });

    it('draws the picture in the avatar when the asset has one', () => {
        render(<ShowAsset {...withAsset({ image_url: '/storage/a1.png' })} />);
        expect(avatar().querySelector('img')).toHaveAttribute('src', '/storage/a1.png');
    });

    it('falls back to the model name, then the asset tag, for the title', () => {
        const cases: [Record<string, unknown>, string, string, string][] = [
            [{ name: null }, 'X1', 'X', 'Assets · INV-7'],
            [{ name: '  ', model_name: 'Field Tablet' }, 'Field Tablet', 'FT', 'Assets · INV-7'],
            [{ name: '', model_name: null }, 'INV-7', 'I', 'Assets · INV-7'],
            [{ name: null, model_name: '', asset_tag: null }, 'Asset', 'A', 'Assets'],
        ];
        for (const [patch, title, initials, eyebrow] of cases) {
            const { unmount } = render(<ShowAsset {...withAsset(patch)} />);
            expect(within(head()).getByRole('heading', { level: 1, name: title })).toBeInTheDocument();
            expect(avatar()).toHaveTextContent(initials);
            expect(within(head()).getByRole('link', { name: eyebrow })).toHaveAttribute('href', '/app/assets');
            unmount();
        }
    });

    it('puts Print QR first and Edit last in the head actions', () => {
        setCan({ 'assets.edit': true });
        render(<ShowAsset {...props} />);
        const actions = [...head().querySelectorAll('a, button')].filter((el) => el.getAttribute('href') !== '/app/assets');
        expect(actions.map((a) => a.textContent?.trim())).toEqual(['Print QR', 'Edit']);
        expect(within(head()).getByRole('link', { name: 'Edit' })).toHaveAttribute('href', '/app/assets/a1/edit');
    });

    it('opens the QR print dialog from the head action', () => {
        render(<ShowAsset {...props} />);
        fireEvent.click(within(head()).getByRole('button', { name: 'Print QR' }));
        expect(screen.getByRole('dialog', { name: 'Print QR (1)' })).toBeInTheDocument();
    });
});

describe('ShowAsset status band and signals', () => {
    beforeEach(() => setCan({}));

    it('shows the checked-out state with the assignee link in the status band', () => {
        render(<ShowAsset {...props} />);
        expect(band()).toHaveTextContent(
            `Checked out to Ada Lovelace since ${formatDate('2025-02-01')} · Return expected ${formatDate('2025-03-01')}`,
        );
        expect(within(band()).getByRole('link', { name: 'Ada Lovelace' })).toHaveAttribute('href', '/app/users/u1');
    });

    it('leaves out the date parts of the checked-out state that are not set', () => {
        render(<ShowAsset {...withAsset({ last_checkout: null, expected_checkin: null })} />);
        expect(band().textContent).toMatch(/Checked out to Ada Lovelace$/);
    });

    it('shows the location in the status band when the asset is not checked out', () => {
        const { unmount } = render(<ShowAsset {...withAsset({ assignee: null })} />);
        expect(band()).toHaveTextContent('Berlin');
        expect(band()).not.toHaveTextContent('Checked out to');
        unmount();
        render(<ShowAsset {...withAsset({ assignee: null, location_name: null })} />);
        expect(band()).toHaveTextContent('No location');
    });

    it('puts Audit, then Check out or Check in, in the status band', () => {
        setCan({ 'assets.audit': true, 'assets.checkin': true });
        render(<ShowAsset {...props} />);
        expect(within(band()).getAllByRole('button').map((b) => b.textContent?.trim())).toEqual([
            expect.stringMatching(/Audit/), expect.stringMatching(/Check in/),
        ]);
    });

    it('keeps the checkout action disabled with its reason when blocked', () => {
        setCan({ 'assets.checkout': true });
        render(<ShowAsset {...withAsset({ assignee: null })} checkoutBlocker="The status is not deployable." />);
        const checkout = within(band()).getByRole('button', { name: /Check out/ });
        expect(checkout).toBeDisabled();
        expect(checkout).toHaveAccessibleDescription('The status is not deployable.');
    });

    it('shows an overdue audit signal', () => {
        render(<ShowAsset {...withAsset({ archived: false, next_audit_date: '2020-01-01', expected_checkin: null })} signalWindows={signalWindows} />);
        const row = document.querySelector('[data-slot="signal-row"]') as HTMLElement;
        expect(row).not.toBeNull();
        const signal = within(row).getByText(/Audit overdue by \d+ days/);
        expect(signal).toHaveTextContent(`(${formatDate('2020-01-01')})`);
        expect(signal.closest('[data-tone]')).toHaveAttribute('data-tone', 'danger');
    });

    it('shows no audit or check-in signal for an archived asset or one with an archived status', () => {
        const due = { next_audit_date: '2020-01-01', expected_checkin: '2020-01-01' };
        const { unmount } = render(<ShowAsset {...withAsset({ ...due, archived: true })} />);
        expect(document.querySelector('[data-slot="signal-row"]')).toBeNull();
        unmount();
        render(<ShowAsset {...withAsset({ ...due, archived: false, status: { id: 's2', name: 'Retired', type: 'archived' } })} />);
        expect(document.querySelector('[data-slot="signal-row"]')).toBeNull();
    });

    it('shows no check-in signal for an asset that is not checked out', () => {
        render(<ShowAsset {...withAsset({ archived: false, assignee: null, expected_checkin: '2020-01-01', next_audit_date: null })} />);
        expect(document.querySelector('[data-slot="signal-row"]')).toBeNull();
    });

    it('still shows the check-in signal of a checked-out asset', () => {
        render(<ShowAsset {...withAsset({ archived: false, expected_checkin: '2020-01-01', next_audit_date: null })} />);
        expect(within(document.querySelector('[data-slot="signal-row"]') as HTMLElement).getByText(/Check-in overdue/)).toBeInTheDocument();
    });

    it('shows no signal row when nothing is due', () => {
        render(<ShowAsset {...withAsset({ archived: false, next_audit_date: null, expected_checkin: null })} />);
        expect(document.querySelector('[data-slot="signal-row"]')).toBeNull();
    });
});

describe('ShowAsset delete', () => {
    it('draws Delete last in the head only with assets.delete', () => {
        setCan({ 'assets.edit': true });
        const { unmount } = render(<ShowAsset {...props} />);
        expect(within(head()).queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
        unmount();
        setCan({ 'assets.edit': true, 'assets.delete': true });
        render(<ShowAsset {...props} />);
        const buttons = within(head()).getAllByRole('button').filter((b) => !b.closest('[data-slot="status-band"]'));
        expect(buttons[buttons.length - 1]).toHaveAccessibleName('Delete');
    });
});

describe('ShowAsset tabs', () => {
    beforeEach(() => setCan({}));

    it('orders the main tabs Overview, Accessories, Licenses, Components, Attachments', () => {
        render(<ShowAsset {...props} />);
        const main = screen.getByRole('tablist', { name: 'Asset sections' });
        expect(within(main).getAllByRole('tab').map((tab) => tab.textContent)).toEqual(
            ['Overview', 'Accessories', 'Licenses', 'Components', 'Attachments'],
        );
    });

    it('shows a count only above 0, and leaves out a tab whose prop is missing', () => {
        const license = { seat_id: 'ls1', license_id: 'l1', name: 'Office', checked_out_at: null };
        render(<ShowAsset {...props} licenses={[license, { ...license, seat_id: 'ls2' }] as never} accessories={null} />);
        const main = screen.getByRole('tablist', { name: 'Asset sections' });
        expect(within(main).getAllByRole('tab').map((tab) => tab.textContent)).toEqual(
            ['Overview', 'Licenses2', 'Components', 'Attachments'],
        );
    });

    it('puts every fact of the overview into its group', () => {
        render(<ShowAsset {...withAsset({ accepted: 'pending' })} />);
        const general = group('General');
        for (const label of ['Asset tag', 'Serial', 'Category', 'Manufacturer', 'Model', 'Tags', 'Requestable', 'Physical', 'BYOD', 'Created', 'Updated']) {
            expect(within(general).getByText(label, { selector: 'dt' })).toBeInTheDocument();
        }
        expect(within(fact('Model', general)).getByText('X1')).toBeInTheDocument();
        expect(within(fact('Tags', general)).getByText('mobile')).toBeInTheDocument();

        const assignment = group('Location & assignment');
        for (const label of ['Assigned to', 'Location', 'Default location', 'Last checkout', 'Last check-in', 'Expected check-in', 'Acceptance', 'Checkouts', 'Check-ins', 'Requests', 'Last audit', 'Next audit']) {
            expect(within(assignment).getByText(label, { selector: 'dt' })).toBeInTheDocument();
        }
        expect(within(fact('Assigned to', assignment)).getByRole('link', { name: 'Ada Lovelace' })).toHaveAttribute('href', '/app/users/u1');
        expect(within(fact('Checkouts', assignment)).getByText('3')).toBeInTheDocument();
        expect(within(fact('Acceptance', assignment)).getByText('Pending')).toBeInTheDocument();

        const purchase = group('Purchase');
        for (const label of ['Supplier', 'Order number', 'Purchase date', 'Purchase cost', 'Warranty', 'Depreciate', 'EOL date']) {
            expect(within(purchase).getByText(label, { selector: 'dt' })).toBeInTheDocument();
        }
        expect(fact('Purchase date', purchase)).toHaveTextContent('Not set');

        const custom = group('Custom fields');
        expect(within(fact('PIN', custom)).getByLabelText('Encrypted')).toBeInTheDocument();
        const remarks = within(fact('Remarks', custom)).getByText(/A very long remark/);
        expect(remarks.textContent).toBe('A very long remark that goes on well past one line of the card and keeps going without a break');
        expect(remarks).toHaveClass('whitespace-pre-line');
        expect(remarks).not.toHaveClass('truncate');

        // Each label sits in exactly one group.
        expect(screen.getAllByText('Location', { selector: 'dt' })).toHaveLength(1);
        expect(screen.getAllByText('Serial', { selector: 'dt' })).toHaveLength(1);
        expect(screen.getAllByText('Asset tag', { selector: 'dt' })).toHaveLength(1);
        expect(within(fact('Asset tag', general)).getByText('INV-7')).toBeInTheDocument();
        expect(within(fact('Asset tag', general)).getByRole('button', { name: /Copy/ })).toBeInTheDocument();
    });

    it('shows the notes full width under the overview grid', () => {
        render(<ShowAsset {...props} />);
        const notes = fact('Notes');
        expect(notes).toHaveTextContent('Line one Line two');
        expect(notes.closest('[data-slot="overview-group"]')).toBeNull();
    });

    it('puts History, Maintenances and Acceptances in the activity tab list', () => {
        setCan({ 'maintenances.view': true });
        render(<ShowAsset {...props} maintenances={[]} />);
        expect(within(activity()).getAllByRole('tab').map((tab) => tab.textContent)).toEqual(
            ['History4', 'Maintenances', 'Acceptances2'],
        );

        openTab(within(activity()).getByRole('tab', { name: /^Acceptances/ }));
        const list = screen.getByRole('list', { name: 'Acceptances' });
        const entries = within(list).getAllByRole('listitem');
        expect(entries).toHaveLength(2);
        expect(within(entries[0]).getByText('Declined')).toBeInTheDocument();
        expect(within(entries[1]).getByText('Accepted')).toBeInTheDocument();
        expect(within(list).queryByText('Checked out')).not.toBeInTheDocument();
    });

    it('leaves out Maintenances without maintenances.view and Acceptances without such entries', () => {
        render(<ShowAsset {...props} history={history.slice(2)} />);
        expect(within(activity()).getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['History2']);
    });

    it('renders the history as a timeline', () => {
        render(<ShowAsset {...props} history={history.slice(2)} />);
        const list = screen.getByRole('list', { name: 'History' });
        const entries = within(list).getAllByRole('listitem');
        expect(entries).toHaveLength(2);
        expect(within(entries[0]).getByText('Checked out')).toBeInTheDocument();
        expect(within(entries[0]).getByText('Cara Causer')).toBeInTheDocument();
        expect(within(entries[0]).getByText('For the trip')).toBeInTheDocument();
        expect(within(entries[1]).getByText('System')).toBeInTheDocument();
    });

    it('opens a main tab named in the address bar', async () => {
        window.history.replaceState({}, '', '/app/assets/a1?tab=attachments');
        try {
            render(<ShowAsset {...props} />);
            await act(async () => {});
            const main = screen.getByRole('tablist', { name: 'Asset sections' });
            expect(within(main).getByRole('tab', { name: 'Attachments' })).toHaveAttribute('aria-selected', 'true');
        } finally {
            window.history.replaceState({}, '', '/');
        }
    });
});

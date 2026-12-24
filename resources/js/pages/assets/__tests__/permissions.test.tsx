import { render, screen, fireEvent, within, act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({ url: '/app/assets', props: {} as Record<string, unknown> }));
const router = vi.hoisted(() => ({ reload: vi.fn(), get: vi.fn(), visit: vi.fn(), delete: vi.fn(), post: vi.fn(), replace: vi.fn() }));
vi.mock('@inertiajs/react', () => ({
    usePage: () => page,
    useForm: (initial: Record<string, unknown>) => ({ data: initial, setData: vi.fn(), post: vi.fn(), put: vi.fn(), reset: vi.fn(), processing: false, errors: {} }),
    Link: ({ href, children, ...rest }: any) => <a href={href} {...rest}>{children}</a>,
    router,
}));
// Like the real layout, the stand-in draws its own heading only while the page keeps the layout's header.
vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, badges, actions, pageHeader = true, children }: { title: string; badges?: React.ReactNode; actions?: React.ReactNode; pageHeader?: boolean; children: React.ReactNode }) => (
        <div>{pageHeader && <><h1>{title}</h1>{badges}{actions}</>}{children}</div>
    ),
}));
vi.mock('@/components/qr-print/qr-print-modal', () => ({ QrPrintModal: () => null }));

import { ConfirmProvider } from '@/hooks/use-confirm';
import AssetsIndex from '../index';
import ShowAsset from '../show';

const setCan = (can: Record<string, boolean>) => { page.props = { auth: { user: null, can } }; };

const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 20)));
/** Opens a menu the way a pointer does. */
const openMenu = async (trigger: HTMLElement) => {
    fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false, pointerType: 'mouse' });
    fireEvent.click(trigger);
    await settle();
};
const rowMenu = () => openMenu(screen.getByRole('button', { name: 'Actions for Laptop' }));
const menuItems = () => screen.getAllByRole('menuitem').map((item) => item.textContent?.trim());

const meta = { current_page: 1, last_page: 1, per_page: 25, total: 1 } as never;
const row = { id: 'a1', name: 'Laptop', asset_tag: 'T1', status: null, category_name: null, manufacturer_name: 'Lenovo', model_name: 'X1', assignee_name: null, serial: 'SN-1', purchase_cost: null, archived: false, created_at: null, maintenances_count: 2, custom: {} };
const indexProps = { assets: { data: [row], meta }, statusOptions: [], categoryOptions: [], manufacturerOptions: [], locationOptions: [] };

describe('AssetsIndex permissions', () => {
    beforeEach(() => setCan({}));

    it('hides New, Import, Export, the bulk menu and row Edit/Delete without permissions', async () => {
        render(<AssetsIndex {...indexProps} />);
        expect(screen.queryByRole('link', { name: 'New asset' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Import' })).not.toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Export' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Bulk actions' })).not.toBeInTheDocument();
        await rowMenu();
        expect(menuItems()).toEqual(['Print QR']);
    });

    it('shows each control with its permission', async () => {
        setCan({ 'assets.create': true, import: true, 'assets.view': true, 'assets.checkout': true, 'assets.edit': true, 'assets.delete': true });
        render(<AssetsIndex {...indexProps} />);
        expect(screen.getByRole('link', { name: 'New asset' })).toHaveAttribute('href', '/app/assets/create');
        expect(screen.getByRole('button', { name: 'Import' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Export' })).toBeInTheDocument();
        await openMenu(screen.getByRole('button', { name: 'Bulk actions' }));
        expect(screen.getByRole('menuitem', { name: /Bulk checkout/ })).toHaveAttribute('href', '/app/assets/bulk-checkout');
        fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
        await settle();
        await rowMenu();
        expect(screen.getByRole('menuitem', { name: 'Edit' })).toHaveAttribute('href', '/app/assets/a1/edit');
        expect(screen.getByRole('menuitem', { name: 'Delete' })).toBeInTheDocument();
    });

    it('orders the head actions Export, Import, Bulk actions, then New', () => {
        setCan({ 'assets.create': true, import: true, 'assets.view': true, 'assets.edit': true });
        render(<AssetsIndex {...indexProps} />);
        const headRoot = document.querySelector('[data-slot="page-head-root"]') as HTMLElement;
        const names = [...headRoot.querySelectorAll('a, button')].map((el) => el.textContent?.trim());
        expect(names).toEqual(['Export', 'Import', 'Bulk actions', 'New asset']);
    });

    it('puts Bulk checkout, Bulk check-in and Bulk edit in the bulk menu, each with its permission', async () => {
        setCan({ 'assets.checkin': true, 'assets.edit': true });
        const { unmount } = render(<AssetsIndex {...indexProps} />);
        await openMenu(screen.getByRole('button', { name: 'Bulk actions' }));
        expect(menuItems()).toEqual(['Bulk check-in', 'Bulk edit']);
        expect(screen.getByRole('menuitem', { name: /Bulk check-in/ })).toHaveAttribute('href', '/app/assets/bulk-checkin');
        expect(screen.getByRole('menuitem', { name: /Bulk edit/ })).toHaveAttribute('href', '/app/assets/bulk-edit');
        unmount();
        setCan({ 'assets.checkout': true });
        render(<AssetsIndex {...indexProps} />);
        await openMenu(screen.getByRole('button', { name: 'Bulk actions' }));
        expect(menuItems()).toEqual(['Bulk checkout']);
    });

    it('needs both import and assets.create for Import', () => {
        setCan({ import: true });
        render(<AssetsIndex {...indexProps} />);
        expect(screen.queryByRole('button', { name: 'Import' })).not.toBeInTheDocument();
    });

    it('hides the maintenances column without maintenances.view', () => {
        render(<AssetsIndex {...indexProps} />);
        expect(screen.queryByText('Maintenances')).not.toBeInTheDocument();
        setCan({ 'maintenances.view': true });
        render(<AssetsIndex {...indexProps} />);
        expect(screen.getByText('Maintenances')).toBeInTheDocument();
    });

    it('hides the bulk "Check out (n)" button without assets.checkout', () => {
        render(<AssetsIndex {...indexProps} />);
        fireEvent.click(screen.getAllByRole('checkbox')[1]);
        expect(screen.getByRole('button', { name: 'Print QR (1)' })).toBeInTheDocument();
        expect(screen.queryByText(/Check out \(1\)/)).not.toBeInTheDocument();
    });

    it('shows the bulk "Check out (n)" button with assets.checkout', () => {
        setCan({ 'assets.checkout': true });
        render(<AssetsIndex {...indexProps} />);
        fireEvent.click(screen.getAllByRole('checkbox')[1]);
        expect(screen.getByText(/Check out \(1\)/)).toBeInTheDocument();
    });

    it('draws the row actions as a row menu with no icon buttons and no View entry', async () => {
        setCan({ 'assets.edit': true, 'assets.delete': true });
        render(<AssetsIndex {...indexProps} />);
        const body = document.querySelector('tr[data-row-key="a1"]') as HTMLElement;
        expect(within(body).queryAllByRole('link')).toHaveLength(0);
        expect(within(body).getAllByRole('button').map((b) => b.getAttribute('aria-label') ?? b.textContent?.trim()))
            .toEqual(['Actions for Laptop']);
        await rowMenu();
        expect(menuItems()).toEqual(['Print QR', 'Edit', 'Delete']);
    });

    it('puts the asset tag first, then the name over its manufacturer and serial', () => {
        const { unmount } = render(<AssetsIndex {...indexProps} />);
        const headers = screen.getAllByRole('columnheader').map((th) => th.textContent?.replace(/[↕↑↓]/g, '').trim()).filter(Boolean);
        expect(headers.slice(0, 2)).toEqual(['Asset tag', 'Name']);
        const name = screen.getByText('Laptop');
        expect(name).toHaveClass('font-semibold');
        expect(name.parentElement).toHaveTextContent('LaptopLenovo · SN-1');
        unmount();
        render(<AssetsIndex {...indexProps} assets={{ data: [{ ...row, name: null }], meta }} />);
        expect(screen.getAllByText('X1').find((el) => el.classList.contains('font-semibold'))).toBeDefined();
    });

    it('names the row menu and selection box after the asset, falling back like the name cell', () => {
        const blank = { ...row, id: 'a2', name: '  ', model_name: 'X2' };
        const tagOnly = { ...row, id: 'a3', name: null, model_name: '', asset_tag: 'T3' };
        const bare = { ...row, id: 'a4', name: null, model_name: null, asset_tag: ' ' };
        render(<AssetsIndex {...indexProps} assets={{ data: [row, blank, tagOnly, bare], meta }} />);
        expect(screen.getAllByRole('button', { name: /^Actions for / }).map((b) => b.getAttribute('aria-label') ?? b.textContent))
            .toEqual(['Actions for Laptop', 'Actions for X2', 'Actions for T3', 'Actions for Asset']);
        expect(screen.getByRole('checkbox', { name: 'Select Laptop' })).toBeInTheDocument();
    });

    it('deletes a row only after the question is confirmed', async () => {
        setCan({ 'assets.delete': true });
        router.delete.mockClear();
        render(<><ConfirmProvider /><AssetsIndex {...indexProps} /></>);
        await rowMenu();
        fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
        const dialog = await screen.findByRole('alertdialog', { name: 'Delete this asset?' });
        expect(router.delete).not.toHaveBeenCalled();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
        await vi.waitFor(() => expect(router.delete).toHaveBeenCalledWith('/app/assets/a1'));
    });
});

const asset = {
    id: 'a1', name: 'Laptop', asset_tag: 'T1', status: null, category_name: null, manufacturer_name: null, model_name: 'X1',
    assignee: null, location_name: null, rtd_location_name: null, supplier_name: null, serial: null, purchase_date: null, purchase_cost: null,
    order_number: null, warranty_months: null, warranty_end: null, asset_eol_date: null, eol_explicit: false, depreciate: null, physical: true,
    requestable: false, byod: null, archived: false, notes: null, image_url: null, last_checkout: null, last_checkin: null, expected_checkin: null,
    last_audit_date: null, next_audit_date: null, checkout_counter: 0, checkin_counter: 0, requests_counter: 0, tags: [], maintenancesCount: 1,
    created_at: null, updated_at: null,
};
const showProps = { asset, attachments: [], attachmentCategoryOptions: [], maintenances: [], maintenanceTotalCost: "0.00", maintenanceTypeOptions: [], supplierOptions: [], history: [], customFields: [], checkoutBlocker: null, signalWindows: { audit: 14, checkin: 7, warranty: 90 } };

describe('ShowAsset permissions', () => {
    beforeEach(() => setCan({}));

    it('hides Edit, Check out and the Maintenances tab without permissions', () => {
        render(<ShowAsset {...showProps} />);
        expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Check out/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Check in/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('tab', { name: /Maintenances/ })).not.toBeInTheDocument();
    });

    it('shows Edit and Check out with their permissions', () => {
        setCan({ 'assets.edit': true, 'assets.checkout': true, 'maintenances.view': true });
        render(<ShowAsset {...showProps} />);
        expect(screen.getByRole('link', { name: 'Edit' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Check out/ })).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: /^Maintenances/ })).toHaveTextContent('Maintenances1');
    });

    it('shows Audit only with assets.audit', () => {
        const { unmount } = render(<ShowAsset {...showProps} />);
        expect(screen.queryByRole('button', { name: /Audit/ })).not.toBeInTheDocument();
        unmount();
        setCan({ 'assets.audit': true });
        render(<ShowAsset {...showProps} />);
        expect(screen.getByRole('button', { name: /Audit/ })).toBeInTheDocument();
    });

    it('shows Check in only with assets.checkin when checked out', () => {
        const checkedOut = { ...showProps, asset: { ...asset, assignee: { type: 'user' as const, name: 'Ada', url: null } } };
        setCan({ 'assets.checkout': true });
        const { unmount } = render(<ShowAsset {...checkedOut} />);
        expect(screen.queryByRole('button', { name: /Check in/ })).not.toBeInTheDocument();
        unmount();
        setCan({ 'assets.checkin': true });
        render(<ShowAsset {...checkedOut} />);
        expect(screen.getByRole('button', { name: /Check in/ })).toBeInTheDocument();
    });

    it('hides the upload form and delete buttons without assets.files', () => {
        const att = { id: 'f1', type: 'pdf', category_label: null, title: 'Doc', note: null, original_name: 'doc.pdf', size: 1, size_label: '1 B', uploaded_by_name: null, created_at: null, url: '/x' };
        const { unmount } = render(<ShowAsset {...showProps} attachments={[att]} />);
        // radix tabs render only the active tab; open attachments
        fireEvent.mouseDown(screen.getByRole('tab', { name: /^Attachments/ }));
        fireEvent.click(screen.getByRole('tab', { name: /^Attachments/ }));
        expect(screen.queryByRole('button', { name: 'Upload' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Delete doc.pdf/ })).not.toBeInTheDocument();
        unmount();
        setCan({ 'assets.files': true });
        render(<ShowAsset {...showProps} attachments={[att]} />);
        fireEvent.mouseDown(screen.getByRole('tab', { name: /^Attachments/ }));
        fireEvent.click(screen.getByRole('tab', { name: /^Attachments/ }));
        expect(screen.getByRole('button', { name: 'Upload' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Delete doc.pdf/ })).toBeInTheDocument();
    });
});

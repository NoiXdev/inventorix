import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({ url: '/app', props: {} as Record<string, unknown> }));
const router = vi.hoisted(() => ({ reload: vi.fn(), get: vi.fn(), visit: vi.fn(), delete: vi.fn() }));
vi.mock('@inertiajs/react', () => ({
    usePage: () => page,
    useForm: () => ({ data: { file: null }, setData: vi.fn(), post: vi.fn(), reset: vi.fn(), processing: false, errors: {} }),
    Link: ({ href, children, ...rest }: any) => <a href={href} {...rest}>{children}</a>,
    router,
}));
// Like the real layout, the stand-in draws its own heading only while the page keeps the layout's header.
vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, actions, pageHeader = true, children }: { title: string; actions?: React.ReactNode; pageHeader?: boolean; children: React.ReactNode }) => (
        <div>{pageHeader && <><h1>{title}</h1>{actions}</>}{children}</div>
    ),
}));

import AssetModels from '../asset-models/index';
import Categories from '../categories/index';
import Manufacturers from '../manufacturers/index';
import Suppliers from '../suppliers/index';
import Locations from '../locations/index';
import StatusLabels from '../status-labels/index';
import Depreciations from '../depreciations/index';
import CustomFields from '../custom-fields/index';
import CustomFieldsets from '../custom-fieldsets/index';
import Departments from '../departments/index';
import Groups from '../groups/index';
import { ConfirmProvider } from '@/hooks/use-confirm';

const meta = { current_page: 1, last_page: 1, per_page: 25, total: 1 } as never;
const list = (r: Record<string, unknown> = {}) => ({ data: [{ id: 'r1', name: 'Thing', ...r }], meta }) as never;

type Case = { name: string; section: string | null; slug: string; newLabel: string; title: string; description?: string; render: () => void };
const cases: Case[] = [
    { name: 'status labels', section: 'statuslabels', slug: 'status-labels', newLabel: 'New status label', title: 'Status labels', description: '2 assets will keep this status.', render: () => render(<StatusLabels labels={list({ type: 'deployable', type_label: 'Deployable', assets_count: 2, system: false, default_label: false, show_in_nav: false })} />) },
    { name: 'custom fields', section: 'customfields', slug: 'custom-fields', newLabel: 'New custom field', title: 'Custom fields', render: () => render(<CustomFields customFields={list({ element_label: 'Text', fieldsets_count: 0 })} elementOptions={[]} />) },
    { name: 'fieldsets', section: 'customfields', slug: 'custom-fieldsets', newLabel: 'New fieldset', title: 'Fieldsets', render: () => render(<CustomFieldsets customFieldsets={list({ fields_count: 0 })} />) },
    { name: 'departments', section: 'departments', slug: 'departments', newLabel: 'New department', title: 'Departments', render: () => render(<Departments departments={list({ users_count: 0 })} locationOptions={[]} />) },
    { name: 'groups', section: null, slug: 'groups', newLabel: 'New group', title: 'Groups', description: 'Its members lose the permissions it grants.', render: () => render(<Groups groups={list({ users_count: 0, summary: '' })} />) },
];

type MasterCase = { name: string; section: string; slug: string; newLabel: string; title: string; description?: string; render: () => void };
const masterCases: MasterCase[] = [
    { name: 'asset models', section: 'models', slug: 'asset-models', newLabel: 'New asset model', title: 'Asset models', render: () => render(<AssetModels assetModels={list({ assets_count: 0 })} manufacturerOptions={[]} categoryOptions={[]} />) },
    { name: 'categories', section: 'categories', slug: 'categories', newLabel: 'New category', title: 'Categories', render: () => render(<Categories categories={list({ require_acceptance: false, checkin_email: false })} typeOptions={[]} />) },
    { name: 'manufacturers', section: 'manufacturers', slug: 'manufacturers', newLabel: 'New manufacturer', title: 'Manufacturers', render: () => render(<Manufacturers manufacturers={list({ models_count: 0, assets_count: 0 })} />) },
    { name: 'suppliers', section: 'suppliers', slug: 'suppliers', newLabel: 'New supplier', title: 'Suppliers', render: () => render(<Suppliers suppliers={list()} countryOptions={[]} />) },
    { name: 'locations', section: 'locations', slug: 'locations', newLabel: 'New location', title: 'Locations', description: '2 assets will keep pointing at it.', render: () => render(<Locations locations={list({ assets_count: 2 })} countryOptions={[]} parentOptions={[]} />) },
    { name: 'depreciations', section: 'depreciations', slug: 'depreciations', newLabel: 'New depreciation', title: 'Depreciations', render: () => render(<Depreciations depreciations={list({ months: 36, depreciation_type: 'x', depreciation_type_label: 'X' })} />) },
];

const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 20)));
/** Opens a menu the way a pointer does. */
const openMenu = async (trigger: HTMLElement) => {
    fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false, pointerType: 'mouse' });
    fireEvent.click(trigger);
    await settle();
};

describe.each(masterCases)('$name index', (c) => {
    const can = (perms: string[]) => { page.props = { errors: {}, auth: { user: null, can: Object.fromEntries(perms.map((p) => [`${c.section}.${p}`, true])) } }; };
    beforeEach(() => {
        can(['create', 'edit', 'delete']);
        page.url = `/app/${c.slug}`;
        router.delete.mockClear();
        router.visit.mockClear();
    });

    it('has one heading, with New in the head', () => {
        c.render();
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByRole('heading', { level: 1, name: c.title })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: c.newLabel })).toHaveAttribute('href', `/app/${c.slug}/create`);
    });

    it('names the row menu after the record', async () => {
        c.render();
        await openMenu(screen.getByRole('button', { name: 'Actions for Thing' }));
        expect(screen.getByRole('menuitem', { name: 'Edit' })).toHaveAttribute('href', `/app/${c.slug}/r1/edit`);
        expect(screen.getByRole('menuitem', { name: 'Delete' })).toBeInTheDocument();
    });

    it('deletes only after the question is confirmed', async () => {
        render(<ConfirmProvider />);
        c.render();
        await openMenu(screen.getByRole('button', { name: 'Actions for Thing' }));
        fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
        const dialog = await screen.findByRole('alertdialog', { name: 'Delete Thing?' });
        if (c.description) expect(dialog).toHaveTextContent(c.description);
        expect(router.delete).not.toHaveBeenCalled();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
        await vi.waitFor(() => expect(router.delete).toHaveBeenCalledWith(`/app/${c.slug}/r1`));
    });

    it('hides New, Edit and Delete without permissions', () => {
        can([]);
        c.render();
        expect(screen.queryByRole('link', { name: c.newLabel })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Actions for Thing' })).not.toBeInTheDocument();
        fireEvent.click(screen.getByText('Thing'));
        expect(router.visit).not.toHaveBeenCalled();
    });

    it('opens the edit page when the row is activated with the edit permission', () => {
        can(['edit']);
        c.render();
        fireEvent.click(screen.getByText('Thing'));
        expect(router.visit).toHaveBeenCalledWith(`/app/${c.slug}/r1/edit`);
    });

    it('offers only Edit with only the edit permission', async () => {
        can(['edit']);
        c.render();
        await openMenu(screen.getByRole('button', { name: 'Actions for Thing' }));
        expect(screen.getAllByRole('menuitem').map((i) => i.textContent?.trim())).toEqual(['Edit']);
    });
});

describe('locations index', () => {
    it('falls back to a generic name', async () => {
        page.props = { errors: {}, auth: { user: null, can: { 'locations.edit': true, 'locations.delete': true } } };
        page.url = '/app/locations';
        render(<Locations locations={list({ name: null, assets_count: 0 })} countryOptions={[]} parentOptions={[]} />);
        const trigger = screen.getByRole('button', { name: 'Actions for location' });
        expect(trigger).toBeInTheDocument();
    });

    it('asks a generic delete question for a nameless location', async () => {
        page.props = { errors: {}, auth: { user: null, can: { 'locations.edit': true, 'locations.delete': true } } };
        page.url = '/app/locations';
        render(<ConfirmProvider />);
        render(<Locations locations={list({ name: null, assets_count: 0 })} countryOptions={[]} parentOptions={[]} />);
        await openMenu(screen.getByRole('button', { name: 'Actions for location' }));
        fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
        expect(await screen.findByRole('alertdialog', { name: 'Delete this location?' })).toBeInTheDocument();
    });
});

describe('asset models index', () => {
    beforeEach(() => { page.props = { errors: {}, auth: { user: null, can: {} } }; page.url = '/app/asset-models'; });
    const models = (r: Record<string, unknown>) => <AssetModels assetModels={list({ assets_count: 0, ...r })} manufacturerOptions={[]} categoryOptions={[]} />;

    it('shows the model number and manufacturer under the name', () => {
        render(models({ model_number: 'M-1', manufacturer_name: 'Acme' }));
        expect(screen.getByText('M-1 · Acme')).toBeInTheDocument();
    });

    it('shows no second line when neither is filled', () => {
        render(models({ model_number: null, manufacturer_name: ' ' }));
        expect(document.querySelector('span.block.text-xs')).toBeNull();
    });
});

describe.each(cases)('$name index', (c) => {
    const can = (perms: string[]) => { page.props = { errors: {}, auth: { user: null, can: Object.fromEntries(perms.map((p) => [`${c.section}.${p}`, true])) } }; };
    // Groups sit behind the superuser route and carry no permission check.
    const checked = c.section !== null;
    beforeEach(() => {
        can(['create', 'edit', 'delete']);
        page.url = `/app/${c.slug}`;
        router.delete.mockClear();
        router.visit.mockClear();
    });

    it('has one heading, with New in the head', () => {
        c.render();
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByRole('heading', { level: 1, name: c.title })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: c.newLabel })).toHaveAttribute('href', `/app/${c.slug}/create`);
    });

    it('names the row menu after the record', async () => {
        c.render();
        await openMenu(screen.getByRole('button', { name: 'Actions for Thing' }));
        expect(screen.getByRole('menuitem', { name: 'Edit' })).toHaveAttribute('href', `/app/${c.slug}/r1/edit`);
        expect(screen.getByRole('menuitem', { name: 'Delete' })).toBeInTheDocument();
    });

    it('deletes only after the question is confirmed', async () => {
        render(<ConfirmProvider />);
        c.render();
        await openMenu(screen.getByRole('button', { name: 'Actions for Thing' }));
        fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
        const dialog = await screen.findByRole('alertdialog', { name: 'Delete Thing?' });
        if (c.description) expect(dialog).toHaveTextContent(c.description);
        expect(router.delete).not.toHaveBeenCalled();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
        await vi.waitFor(() => expect(router.delete).toHaveBeenCalledWith(`/app/${c.slug}/r1`));
    });

    it.runIf(checked)('hides New, Edit and Delete without permissions', () => {
        can([]);
        c.render();
        expect(screen.queryByRole('link', { name: c.newLabel })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Actions for Thing' })).not.toBeInTheDocument();
        fireEvent.click(screen.getByText('Thing'));
        expect(router.visit).not.toHaveBeenCalled();
    });

    it('opens the edit page when the row is activated with the edit permission', () => {
        can(['edit']);
        c.render();
        fireEvent.click(screen.getByText('Thing'));
        expect(router.visit).toHaveBeenCalledWith(`/app/${c.slug}/r1/edit`);
    });

    it.runIf(checked)('offers only Edit with only the edit permission', async () => {
        can(['edit']);
        c.render();
        await openMenu(screen.getByRole('button', { name: 'Actions for Thing' }));
        expect(screen.getAllByRole('menuitem').map((i) => i.textContent?.trim())).toEqual(['Edit']);
    });
});

describe('status labels index', () => {
    it('keeps the delete of a system label disabled, with the reason', async () => {
        page.props = { errors: {}, auth: { user: null, can: { 'statuslabels.delete': true } } };
        page.url = '/app/status-labels';
        router.delete.mockClear();
        render(<ConfirmProvider />);
        render(<StatusLabels labels={list({ type: 'deployable', type_label: 'Deployable', assets_count: 0, system: true, default_label: false, show_in_nav: false })} />);
        await openMenu(screen.getByRole('button', { name: 'Actions for Thing' }));
        // The hint sits inside the item, so the name carries it as well as the description.
        const item = screen.getByRole('menuitem', { name: /^Delete/ });
        expect(item).toHaveAttribute('aria-disabled', 'true');
        expect(item).toHaveAccessibleDescription('Used by handovers; can be renamed but not deleted');
        fireEvent.click(item);
        await settle();
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
        expect(router.delete).not.toHaveBeenCalled();
    });
});

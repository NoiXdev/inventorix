import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({ url: '/app', props: {} as Record<string, unknown> }));
const router = vi.hoisted(() => ({ reload: vi.fn(), get: vi.fn(), visit: vi.fn(), delete: vi.fn() }));
vi.mock('@inertiajs/react', () => ({
    usePage: () => page,
    useForm: () => ({ data: { file: null }, setData: vi.fn(), post: vi.fn(), reset: vi.fn(), processing: false, errors: {} }),
    Link: ({ href, children, ...rest }: any) => <a href={href} {...rest}>{children}</a>,
    router,
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, actions, children }: { title: string; actions?: React.ReactNode; children: React.ReactNode }) => <div><h1>{title}</h1>{actions}{children}</div>,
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
    { name: 'asset models', section: 'models', slug: 'asset-models', newLabel: 'New asset model', title: 'Asset models', render: () => render(<AssetModels assetModels={list({ assets_count: 0 })} manufacturerOptions={[]} categoryOptions={[]} />) },
    { name: 'categories', section: 'categories', slug: 'categories', newLabel: 'New category', title: 'Categories', render: () => render(<Categories categories={list({ require_acceptance: false, checkin_email: false })} typeOptions={[]} />) },
    { name: 'manufacturers', section: 'manufacturers', slug: 'manufacturers', newLabel: 'New manufacturer', title: 'Manufacturers', render: () => render(<Manufacturers manufacturers={list({ models_count: 0, assets_count: 0 })} />) },
    { name: 'suppliers', section: 'suppliers', slug: 'suppliers', newLabel: 'New supplier', title: 'Suppliers', render: () => render(<Suppliers suppliers={list()} countryOptions={[]} />) },
    { name: 'locations', section: 'locations', slug: 'locations', newLabel: 'New location', title: 'Locations', description: '2 assets will keep pointing at it.', render: () => render(<Locations locations={list({ assets_count: 2 })} countryOptions={[]} parentOptions={[]} />) },
    { name: 'status labels', section: 'statuslabels', slug: 'status-labels', newLabel: 'New status label', title: 'Status labels', description: '2 assets will keep this status.', render: () => render(<StatusLabels labels={list({ type: 'deployable', type_label: 'Deployable', assets_count: 2, system: false, default_label: false, show_in_nav: false })} />) },
    { name: 'depreciations', section: 'depreciations', slug: 'depreciations', newLabel: 'New depreciation', title: 'Depreciations', render: () => render(<Depreciations depreciations={list({ months: 36, depreciation_type: 'x', depreciation_type_label: 'X' })} />) },
    { name: 'custom fields', section: 'customfields', slug: 'custom-fields', newLabel: 'New custom field', title: 'Custom fields', render: () => render(<CustomFields customFields={list({ element_label: 'Text', fieldsets_count: 0 })} elementOptions={[]} />) },
    { name: 'fieldsets', section: 'customfields', slug: 'custom-fieldsets', newLabel: 'New fieldset', title: 'Fieldsets', render: () => render(<CustomFieldsets customFieldsets={list({ fields_count: 0 })} />) },
    { name: 'departments', section: 'departments', slug: 'departments', newLabel: 'New department', title: 'Departments', render: () => render(<Departments departments={list({ users_count: 0 })} locationOptions={[]} />) },
    { name: 'groups', section: null, slug: 'groups', newLabel: 'New group', title: 'Groups', description: 'Its members lose the permissions it grants.', render: () => render(<Groups groups={list({ users_count: 0, summary: '' })} />) },
];

describe.each(cases)('$name index', (c) => {
    beforeEach(() => {
        page.props = { errors: {}, auth: { user: null, can: c.section ? { [`${c.section}.create`]: true, [`${c.section}.edit`]: true, [`${c.section}.delete`]: true } : {} } };
        router.delete.mockClear();
    });

    it('has one heading, with New in the header', () => {
        c.render();
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByRole('heading', { level: 1, name: c.title })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: c.newLabel })).toHaveAttribute('href', `/app/${c.slug}/create`);
    });

    it('names the row actions after the record', () => {
        c.render();
        expect(screen.getByRole('link', { name: 'Edit Thing' })).toHaveAttribute('href', `/app/${c.slug}/r1/edit`);
        expect(screen.getByRole('button', { name: 'Delete Thing' })).toBeInTheDocument();
    });

    it('deletes only after the question is confirmed', async () => {
        render(<ConfirmProvider />);
        c.render();
        fireEvent.click(screen.getByRole('button', { name: 'Delete Thing' }));
        const dialog = await screen.findByRole('alertdialog', { name: 'Delete Thing?' });
        if (c.description) expect(dialog).toHaveTextContent(c.description);
        expect(router.delete).not.toHaveBeenCalled();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
        await vi.waitFor(() => expect(router.delete).toHaveBeenCalledWith(`/app/${c.slug}/r1`));
    });
});

describe('status labels index', () => {
    it('keeps the delete of a system label disabled, with the reason', () => {
        page.props = { errors: {}, auth: { user: null, can: { 'statuslabels.delete': true } } };
        render(<StatusLabels labels={list({ type: 'deployable', type_label: 'Deployable', assets_count: 0, system: true, default_label: false, show_in_nav: false })} />);
        const button = screen.getByRole('button', { name: 'Delete Thing' });
        expect(button).toBeDisabled();
        expect(button).toHaveAccessibleDescription('Used by handovers; can be renamed but not deleted');
    });
});

import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({ url: '/app/groups/create', props: { auth: { user: null, can: {} } } as Record<string, unknown> }));
const fns = vi.hoisted(() => ({ post: vi.fn(), put: vi.fn(), submit: vi.fn(), reset: vi.fn() }));
const formState = vi.hoisted(() => ({ processing: false, isDirty: false, errors: {} as Record<string, string> }));
vi.mock('@inertiajs/react', async () => {
    const { useState } = await import('react');
    return {
        usePage: () => page,
        Link: ({ children, href, className }: any) => <a href={href} className={className}>{children}</a>,
        useForm: (initial: Record<string, unknown>) => {
            const [data, setState] = useState<Record<string, unknown>>({ ...initial });
            return {
                data,
                setData: (k: string, v: unknown) => setState((d) => ({ ...d, [k]: v })),
                post: (...a: unknown[]) => fns.post(...a),
                put: (...a: unknown[]) => fns.put(...a),
                submit: (...a: unknown[]) => fns.submit(...a),
                reset: () => fns.reset(),
                processing: formState.processing,
                isDirty: formState.isDirty,
                errors: formState.errors,
            };
        },
    };
});
vi.mock('@/layouts/app-layout', () => ({ default: ({ children }: any) => <div>{children}</div> }));

import { GroupForm } from '../group-form';

const catalogue = [{ section: 'assets', label: 'Assets', permissions: [{ value: 'assets.view', label: 'View assets' }] }];
const initial = { id: 'g1', name: 'IT', notes: 'Admins.', permissions: { 'assets.view': 1 as const } };
const chrome = {
    title: 'Edit group',
    breadcrumbs: [],
    eyebrow: { label: 'Groups', href: '/app/groups' },
    cancelHref: '/app/groups',
};

const renderForm = (props: Partial<React.ComponentProps<typeof GroupForm>> = {}) =>
    render(<GroupForm {...chrome} catalogue={catalogue} submitUrl="/app/groups" method="post" {...props} />);
const renderEdit = () => renderForm({ initial, submitUrl: '/app/groups/g1', method: 'put' });

describe('GroupForm on the form page', () => {
    beforeEach(() => {
        for (const f of Object.values(fns)) f.mockClear();
        formState.processing = false; formState.isDirty = false; formState.errors = {};
    });

    it('renders every field', () => {
        renderForm();
        expect(screen.getByLabelText(/^Name/)).toBeInTheDocument();
        expect(screen.getByLabelText(/^Notes/)).toBeInTheDocument();
        expect(screen.getByText('View assets')).toBeInTheDocument();
    });

    it('prefills from the given record', () => {
        renderEdit();
        expect(screen.getByLabelText(/^Name/)).toHaveValue('IT');
        expect(screen.getByLabelText(/^Notes/)).toHaveValue('Admins.');
    });

    it('has one Save and the section headings', () => {
        renderForm();
        expect(screen.getAllByRole('button', { name: 'Save' })).toHaveLength(1);
        for (const name of ['General', 'Permissions']) {
            expect(screen.getByRole('heading', { name })).toBeInTheDocument();
        }
    });

    it('spans the wide controls', () => {
        renderForm();
        expect(screen.getByLabelText(/^Name/).closest('.md\\:col-span-2')).not.toBeNull();
        expect(screen.getByLabelText(/^Notes/).closest('.md\\:col-span-2')).not.toBeNull();
        expect(screen.getByText('View assets').closest('.md\\:col-span-2')).not.toBeNull();
    });

    it('shows a permission error under the matrix', () => {
        formState.errors = { 'permissions.assets.view': 'Invalid permission.' };
        renderForm();
        expect(screen.getByText('Invalid permission.')).toBeInTheDocument();
    });

    it('cancels to the list', () => {
        const { unmount } = renderForm();
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/groups');
        unmount();
        renderEdit();
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/groups');
    });

    it('submits to the given url', () => {
        renderEdit();
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(fns.submit).toHaveBeenCalledWith('put', '/app/groups/g1');
    });

    it('discards changes', () => {
        formState.isDirty = true;
        renderForm();
        fireEvent.click(screen.getByRole('button', { name: 'Discard' }));
        expect(fns.reset).toHaveBeenCalledTimes(1);
    });
});

describe('Group create and edit pages', () => {
    it('the create page shows the title and links the eyebrow to the list', async () => {
        page.url = '/app/groups/create';
        const { default: Create } = await import('../create');
        render(<Create catalogue={catalogue} />);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('New group');
        expect(screen.getAllByRole('link').some((a) => a.getAttribute('href') === '/app/groups' && a.textContent?.includes('Groups'))).toBe(true);
    });

    it('the edit page shows the title and the record name in the eyebrow', async () => {
        page.url = '/app/groups/g1/edit';
        const { default: Edit } = await import('../edit');
        render(<Edit group={initial} catalogue={catalogue} />);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Edit group');
        expect(screen.getAllByRole('link').some((a) => a.getAttribute('href') === '/app/groups' && a.textContent?.includes('IT'))).toBe(true);
    });
});

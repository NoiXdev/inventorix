import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({ url: '/app/status-labels/create', props: { auth: { user: null, can: {} } } as Record<string, unknown> }));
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

import { StatusLabelForm } from '../status-label-form';

const typeOptions = [{ value: 'deployable', label: 'Deployable' }, { value: 'archived', label: 'Archived' }];
const initial = { id: 's1', name: 'In repair', type: 'archived', notes: 'At the vendor.', show_in_nav: true, default_label: false, system: false };
const chrome = {
    title: 'Edit status label',
    breadcrumbs: [],
    eyebrow: { label: 'Status labels', href: '/app/status-labels' },
    cancelHref: '/app/status-labels',
};

const renderForm = (props: Partial<React.ComponentProps<typeof StatusLabelForm>> = {}) =>
    render(<StatusLabelForm {...chrome} typeOptions={typeOptions} submitUrl="/app/status-labels" method="post" {...props} />);
const renderEdit = (extra = {}) => renderForm({ initial: { ...initial, ...extra }, submitUrl: '/app/status-labels/s1', method: 'put' });

describe('StatusLabelForm on the form page', () => {
    beforeEach(() => {
        for (const f of Object.values(fns)) f.mockClear();
        formState.processing = false; formState.isDirty = false; formState.errors = {};
    });

    it('renders every field', () => {
        renderForm();
        for (const label of ['Name', 'Status type', 'Default for new assets', 'Show in navigation', 'Notes']) {
            expect(screen.getByLabelText(new RegExp(`^${label}`))).toBeInTheDocument();
        }
    });

    it('prefills from the given record', () => {
        renderEdit();
        expect(screen.getByLabelText(/^Name/)).toHaveValue('In repair');
        expect(screen.getByLabelText(/^Notes/)).toHaveValue('At the vendor.');
        expect(screen.getAllByText('Archived').length).toBeGreaterThan(0);
        expect(screen.getByLabelText(/^Show in navigation/)).toBeChecked();
        expect(screen.getByLabelText(/^Default for new assets/)).not.toBeChecked();
    });

    it('has one Save and the section headings', () => {
        renderForm();
        expect(screen.getAllByRole('button', { name: 'Save' })).toHaveLength(1);
        for (const name of ['General', 'Notes']) {
            expect(screen.getByRole('heading', { name })).toBeInTheDocument();
        }
    });

    it('spans the wide controls', () => {
        renderForm();
        expect(screen.getByLabelText(/^Name/).closest('.md\\:col-span-2')).not.toBeNull();
        expect(screen.getByLabelText(/^Notes/).closest('.md\\:col-span-2')).not.toBeNull();
    });

    it('explains a system label', () => {
        const hint = /so it can be renamed but not deleted/;
        const { unmount } = renderEdit({ system: true });
        expect(screen.getByText(hint)).toBeInTheDocument();
        unmount();
        renderEdit({ system: false });
        expect(screen.queryByText(hint)).not.toBeInTheDocument();
    });

    it('cancels to the list', () => {
        const { unmount } = renderForm();
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/status-labels');
        unmount();
        renderEdit();
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/status-labels');
    });

    it('submits to the given url', () => {
        renderEdit();
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(fns.submit).toHaveBeenCalledWith('put', '/app/status-labels/s1');
    });

    it('discards changes', () => {
        formState.isDirty = true;
        renderForm();
        fireEvent.click(screen.getByRole('button', { name: 'Discard' }));
        expect(fns.reset).toHaveBeenCalledTimes(1);
    });
});

describe('Status label create and edit pages', () => {
    it('the create page shows the title and links the eyebrow to the list', async () => {
        page.url = '/app/status-labels/create';
        const { default: Create } = await import('../create');
        render(<Create typeOptions={typeOptions} />);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('New status label');
        expect(screen.getAllByRole('link').some((a) => a.getAttribute('href') === '/app/status-labels' && a.textContent?.includes('Status labels'))).toBe(true);
    });

    it('the edit page shows the title and the record name in the eyebrow', async () => {
        page.url = '/app/status-labels/s1/edit';
        const { default: Edit } = await import('../edit');
        render(<Edit label={initial} typeOptions={typeOptions} />);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Edit status label');
        expect(screen.getAllByRole('link').some((a) => a.getAttribute('href') === '/app/status-labels' && a.textContent?.includes('In repair'))).toBe(true);
    });
});

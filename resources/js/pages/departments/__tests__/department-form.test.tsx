import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({ url: '/app/departments/create', props: { auth: { user: null, can: {} } } as Record<string, unknown> }));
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

import { DepartmentForm } from '../department-form';

const managerOptions = [{ value: 'u1', label: 'Ada Lovelace' }];
const locationOptions = [{ value: 'l1', label: 'Berlin HQ' }];
const initial = { id: 'd1', name: 'Finance', manager_id: 'u1', location_id: 'l1', notes: 'Floor 3.' };
const chrome = {
    title: 'Edit department',
    breadcrumbs: [],
    eyebrow: { label: 'Departments', href: '/app/departments' },
    cancelHref: '/app/departments',
};

const renderForm = (props: Partial<React.ComponentProps<typeof DepartmentForm>> = {}) =>
    render(<DepartmentForm {...chrome} managerOptions={managerOptions} locationOptions={locationOptions}
        submitUrl="/app/departments" method="post" {...props} />);
const renderEdit = () => renderForm({ initial, submitUrl: '/app/departments/d1', method: 'put' });

describe('DepartmentForm on the form page', () => {
    beforeEach(() => {
        for (const f of Object.values(fns)) f.mockClear();
        formState.processing = false; formState.isDirty = false; formState.errors = {};
    });

    it('renders every field', () => {
        renderForm();
        for (const label of ['Name', 'Manager', 'Location', 'Notes']) {
            expect(screen.getByLabelText(new RegExp(`^${label}`))).toBeInTheDocument();
        }
    });

    it('prefills from the given record', () => {
        renderEdit();
        expect(screen.getByLabelText(/^Name/)).toHaveValue('Finance');
        expect(screen.getByLabelText(/^Notes/)).toHaveValue('Floor 3.');
        expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
        expect(screen.getByText('Berlin HQ')).toBeInTheDocument();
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

    it('cancels to the list', () => {
        const { unmount } = renderForm();
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/departments');
        unmount();
        renderEdit();
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/departments');
    });

    it('submits to the given url', () => {
        renderForm();
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(fns.post).toHaveBeenCalledWith('/app/departments');
        expect(fns.put).not.toHaveBeenCalled();
    });

    it('updates through put on edit', () => {
        renderEdit();
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(fns.put).toHaveBeenCalledWith('/app/departments/d1');
    });

    it('discards changes', () => {
        formState.isDirty = true;
        renderForm();
        fireEvent.click(screen.getByRole('button', { name: 'Discard' }));
        expect(fns.reset).toHaveBeenCalledTimes(1);
    });
});

describe('Department create and edit pages', () => {
    it('the create page shows the title and links the eyebrow to the list', async () => {
        page.url = '/app/departments/create';
        const { default: Create } = await import('../create');
        render(<Create managerOptions={managerOptions} locationOptions={locationOptions} />);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('New department');
        expect(screen.getAllByRole('link').some((a) => a.getAttribute('href') === '/app/departments' && a.textContent?.includes('Departments'))).toBe(true);
    });

    it('the edit page shows the title and the record name in the eyebrow', async () => {
        page.url = '/app/departments/d1/edit';
        const { default: Edit } = await import('../edit');
        render(<Edit department={initial} managerOptions={managerOptions} locationOptions={locationOptions} />);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Edit department');
        expect(screen.getAllByRole('link').some((a) => a.getAttribute('href') === '/app/departments' && a.textContent?.includes('Finance'))).toBe(true);
    });
});

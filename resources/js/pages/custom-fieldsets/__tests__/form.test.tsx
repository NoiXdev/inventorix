import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({ url: '/app/custom-fieldsets/create', props: { auth: { user: null, can: {} } } as Record<string, unknown> }));
const fns = vi.hoisted(() => ({ submit: vi.fn(), reset: vi.fn() }));
const formState = vi.hoisted(() => ({ processing: false, isDirty: false, errors: {} as Record<string, string> }));
vi.mock('@inertiajs/react', async () => {
    const { useState } = await import('react');
    return {
        usePage: () => page,
        Link: ({ children, href, className }: any) => <a href={href} className={className}>{children}</a>,
        useForm: (initial: Record<string, unknown>) => {
            const [data, setState] = useState<Record<string, any>>({ ...initial });
            return {
                data,
                setData: (k: string, v: unknown) => setState((d) => ({ ...d, [k]: v })),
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

import { CustomFieldsetForm } from '../custom-fieldset-form';

const available = [
    { id: 'f1', name: 'Serial', element_label: 'Text', auto_add_to_fieldsets: false },
    { id: 'f2', name: 'Warranty', element_label: 'Date', auto_add_to_fieldsets: false },
];
const initial = { id: 's', name: 'Laptops', fields: [{ id: 'f1', required: true }, { id: 'f2', required: false }] };
const chrome = {
    title: 'Edit fieldset',
    breadcrumbs: [],
    eyebrow: { label: 'Fieldsets', href: '/app/custom-fieldsets' },
    cancelHref: '/app/custom-fieldsets',
};

const renderForm = (props: Partial<React.ComponentProps<typeof CustomFieldsetForm>> = {}) =>
    render(<CustomFieldsetForm {...chrome} availableFields={available} submitUrl="/app/custom-fieldsets" method="post" {...props} />);
const renderEdit = () => renderForm({ initial, submitUrl: '/app/custom-fieldsets/s', method: 'put' });

describe('CustomFieldsetForm', () => {
    beforeEach(() => {
        for (const f of Object.values(fns)) f.mockClear();
        formState.processing = false; formState.isDirty = false; formState.errors = {};
    });

    it('lists the fields in order with their type, a required switch and ordering controls', () => {
        renderEdit();
        const items = screen.getAllByRole('listitem');
        expect(items).toHaveLength(2);
        expect(items[0]).toHaveTextContent('Serial');
        expect(items[0]).toHaveTextContent('Text');
        expect(screen.getByRole('switch', { name: 'Serial required' })).toBeChecked();
        expect(screen.getByRole('switch', { name: 'Warranty required' })).not.toBeChecked();
        expect(screen.getAllByRole('button', { name: 'Move up' })[0]).toBeDisabled();
        expect(screen.getAllByRole('button', { name: 'Move down' })[1]).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Remove Serial' })).toBeInTheDocument();
    });

    it('prefills the name', () => {
        renderEdit();
        expect(screen.getByLabelText(/^Name/)).toHaveValue('Laptops');
    });

    it('has one Save and the section headings', () => {
        renderForm();
        expect(screen.getAllByRole('button', { name: 'Save' })).toHaveLength(1);
        expect(screen.getByRole('heading', { name: 'General' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Fields' })).toBeInTheDocument();
    });

    it('spans the wide controls and keeps the add select at half width', () => {
        renderForm({ initial: { ...initial, fields: [{ id: 'f1', required: true }] } });
        expect(screen.getByLabelText(/^Name/).closest('.md\\:col-span-2')).not.toBeNull();
        expect(screen.getAllByRole('listitem')[0].closest('.md\\:col-span-2')).not.toBeNull();
        const add = screen.getByLabelText(/^Add field/);
        expect(add).toBeInTheDocument();
        expect(add.closest('.md\\:col-span-2')).toBeNull();
    });

    it('cancels to the list', () => {
        const { unmount } = renderForm();
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/custom-fieldsets');
        unmount();
        renderEdit();
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/custom-fieldsets');
    });

    it('submits through the form', () => {
        renderForm();
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(fns.submit).toHaveBeenCalledWith('post', '/app/custom-fieldsets');
    });

    it('updates through put on edit', () => {
        renderEdit();
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(fns.submit).toHaveBeenCalledWith('put', '/app/custom-fieldsets/s');
    });

    it('discards changes', () => {
        formState.isDirty = true;
        renderForm();
        fireEvent.click(screen.getByRole('button', { name: 'Discard' }));
        expect(fns.reset).toHaveBeenCalledTimes(1);
    });
});

describe('Custom fieldset create and edit pages', () => {
    it('the create page shows the title and links the eyebrow to the list', async () => {
        page.url = '/app/custom-fieldsets/create';
        const { default: Create } = await import('../create');
        render(<Create availableFields={available} initialFields={[]} />);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('New fieldset');
        expect(screen.getAllByRole('link').some((a) => a.getAttribute('href') === '/app/custom-fieldsets')).toBe(true);
    });

    it('the edit page shows the title and the record name in the eyebrow', async () => {
        page.url = '/app/custom-fieldsets/s/edit';
        const { default: Edit } = await import('../edit');
        render(<Edit customFieldset={initial} availableFields={available} />);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Edit fieldset');
        expect(screen.getAllByRole('link').some((a) => a.getAttribute('href') === '/app/custom-fieldsets' && a.textContent?.includes('Laptops'))).toBe(true);
    });
});

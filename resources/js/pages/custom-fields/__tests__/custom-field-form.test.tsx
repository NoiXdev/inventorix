import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({ url: '/app/custom-fields/create', props: { auth: { user: null, can: {} } } as Record<string, unknown> }));
const fns = vi.hoisted(() => ({ post: vi.fn(), put: vi.fn(), submit: vi.fn(), submitted: vi.fn(), reset: vi.fn() }));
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
                setData: (k: any, v?: unknown) => setState((d) => (typeof k === 'function' ? k(d) : { ...d, [k]: v })),
                post: (...a: unknown[]) => fns.post(...a),
                put: (...a: unknown[]) => fns.put(...a),
                submit: (...a: unknown[]) => { fns.submitted(data); return fns.submit(...a); },
                reset: () => fns.reset(),
                processing: formState.processing,
                isDirty: formState.isDirty,
                errors: formState.errors,
            };
        },
    };
});
vi.mock('@/layouts/app-layout', () => ({ default: ({ children }: any) => <div>{children}</div> }));

import { CustomFieldForm } from '../custom-field-form';

const options = {
    elementOptions: [
        { value: 'text', label: 'Text' }, { value: 'select', label: 'Select' },
        { value: 'radio', label: 'Radio' }, { value: 'checkbox', label: 'Checkbox' },
    ],
    formatOptions: [
        { value: 'ANY', label: 'Any' }, { value: 'CUSTOM REGEX', label: 'Custom regex' }, { value: 'EMAIL', label: 'Email' },
    ],
    textOnlyFormats: ['CUSTOM REGEX', 'EMAIL'],
};
const initial = {
    id: 'c1', name: 'Serial', db_column: 'cf_serial', element: 'text', format: 'ANY', custom_regex: null,
    field_values: null, help_text: 'Printed on the back.', field_encrypted: false, show_in_email: false,
    show_in_requestable_list: false, is_unique: true, display_in_user_view: false, auto_add_to_fieldsets: false,
    show_in_listview: false, display_checkin: false, display_audit: false,
};
const chrome = {
    title: 'Edit custom field',
    breadcrumbs: [],
    eyebrow: { label: 'Custom fields', href: '/app/custom-fields' },
    cancelHref: '/app/custom-fields',
};

const renderForm = (props: Partial<React.ComponentProps<typeof CustomFieldForm>> = {}) =>
    render(<CustomFieldForm {...chrome} {...options} submitUrl="/app/custom-fields" method="post" {...props} />);
const renderEdit = () => renderForm({ initial, submitUrl: '/app/custom-fields/c1', method: 'put' });

describe('CustomFieldForm on the form page', () => {
    beforeEach(() => {
        for (const f of Object.values(fns)) f.mockClear();
        formState.processing = false; formState.isDirty = false; formState.errors = {};
    });

    it('renders the base fields', () => {
        renderForm();
        for (const label of ['Name', 'Element', 'Format', 'Help text']) {
            expect(screen.getByLabelText(new RegExp(`^${label}`))).toBeInTheDocument();
        }
    });

    it('prefills from the given record and names the stored column', () => {
        renderEdit();
        expect(screen.getByLabelText(/^Name/)).toHaveValue('Serial');
        expect(screen.getByLabelText(/^Help text/)).toHaveValue('Printed on the back.');
        expect(screen.getByText('cf_serial')).toBeInTheDocument();
        expect(screen.getByRole('switch', { name: /Unique/ })).toBeChecked();
    });

    it('has one Save and the section headings', () => {
        renderForm();
        expect(screen.getAllByRole('button', { name: 'Save' })).toHaveLength(1);
        for (const name of ['General', 'Behaviour', 'Display']) {
            expect(screen.getByRole('heading', { name })).toBeInTheDocument();
        }
    });

    it('spans the wide controls', () => {
        renderEdit();
        expect(screen.getByLabelText(/^Name/).closest('.md\\:col-span-2')).not.toBeNull();
        expect(screen.getByText('cf_serial').closest('.md\\:col-span-2')).not.toBeNull();
        expect(screen.getByLabelText(/^Help text/).closest('.md\\:col-span-2')).not.toBeNull();
    });

    it('cancels to the list', () => {
        const { unmount } = renderForm();
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/custom-fields');
        unmount();
        renderEdit();
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/custom-fields');
    });

    it('submits to the given url', () => {
        renderForm();
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(fns.submit).toHaveBeenCalledWith('post', '/app/custom-fields');
    });

    it('updates through put on edit', () => {
        renderEdit();
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(fns.submit).toHaveBeenCalledWith('put', '/app/custom-fields/c1');
    });

    it('discards changes', () => {
        formState.isDirty = true;
        renderForm();
        fireEvent.click(screen.getByRole('button', { name: 'Discard' }));
        expect(fns.reset).toHaveBeenCalledTimes(1);
    });

    it('shows the options only for a choice element', () => {
        renderForm({ initial: { ...initial, element: 'select' } });
        expect(screen.getByLabelText(/^Options/)).toBeInTheDocument();
    });

    it.each(['radio', 'checkbox'])('shows the options for %s', (element) => {
        renderForm({ initial: { ...initial, element } });
        expect(screen.getByLabelText(/^Options/)).toBeInTheDocument();
    });

    it('hides the options for the text element', () => {
        renderForm({ initial });
        expect(screen.queryByLabelText(/^Options/)).toBeNull();
    });

    it('drops a text-only format when leaving text', () => {
        renderForm({ initial: { ...initial, format: 'EMAIL' } });
        expect(screen.getByLabelText(/^Format/)).toHaveTextContent('Email');
        fireEvent.click(screen.getByLabelText(/^Element/));
        fireEvent.click(screen.getByRole('option', { name: 'Select' }));
        expect(screen.getByLabelText(/^Format/)).toHaveTextContent('Any');
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(fns.submit).toHaveBeenCalledWith('post', '/app/custom-fields');
        expect(fns.submitted).toHaveBeenCalledWith(expect.objectContaining({ element: 'select', format: 'ANY' }));
    });

    it('shows the regex field only for a custom regex', () => {
        const { unmount } = renderForm({ initial: { ...initial, format: 'CUSTOM REGEX' } });
        expect(screen.getByLabelText(/^Regular expression/)).toBeInTheDocument();
        unmount();
        renderForm({ initial });
        expect(screen.queryByLabelText(/^Regular expression/)).toBeNull();
    });
});

describe('Custom field create and edit pages', () => {
    it('the create page shows the title and links the eyebrow to the list', async () => {
        page.url = '/app/custom-fields/create';
        const { default: Create } = await import('../create');
        render(<Create {...options} />);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('New custom field');
        expect(screen.getAllByRole('link').some((a) => a.getAttribute('href') === '/app/custom-fields')).toBe(true);
    });

    it('the edit page shows the title and the record name in the eyebrow', async () => {
        page.url = '/app/custom-fields/c1/edit';
        const { default: Edit } = await import('../edit');
        render(<Edit customField={initial} {...options} />);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Edit custom field');
        expect(screen.getAllByRole('link').some((a) => a.getAttribute('href') === '/app/custom-fields' && a.textContent?.includes('Serial'))).toBe(true);
    });
});

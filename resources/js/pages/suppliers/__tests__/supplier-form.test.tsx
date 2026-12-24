import { render, screen, fireEvent } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const post = vi.fn();
const transform = vi.fn();
const reset = vi.fn();
const formState = vi.hoisted(() => ({ processing: false, isDirty: false, errors: {} as Record<string, string>, data: {} as Record<string, unknown> }));
vi.mock('@inertiajs/react', async () => {
    const { useState } = await import('react');
    return {
        usePage: () => ({ url: '/app/suppliers/create', props: { auth: { user: null, can: {} } } }),
        Link: ({ children, href, className }: any) => <a href={href} className={className}>{children}</a>,
        useForm: (initial: Record<string, unknown>) => {
            const [data, setState] = useState<Record<string, unknown>>({ ...initial });
            formState.data = data;
            return {
                data,
                setData: (k: string | ((d: Record<string, unknown>) => Record<string, unknown>), v?: unknown) =>
                    setState((d) => (typeof k === 'function' ? { ...d, ...k(d) } : { ...d, [k]: v })),
                transform: (fn: unknown) => transform(fn),
                post: (...a: unknown[]) => post(...a),
                reset: () => reset(),
                processing: formState.processing,
                isDirty: formState.isDirty,
                errors: formState.errors,
            };
        },
    };
});
vi.mock('@/layouts/app-layout', () => ({
    default: ({ children }: any) => <div>{children}</div>,
}));

import { SupplierForm } from '../supplier-form';

beforeAll(() => {
    URL.createObjectURL = vi.fn(() => 'blob:preview');
    URL.revokeObjectURL = vi.fn();
});

const initial = {
    id: 'm1',
    name: 'Acme',
    address: 'Main St 1',
    address2: 'Floor 2',
    city: 'Berlin',
    state: 'BE',
    zip: '10115',
    country: 'DE',
    phone: '+49 30 123456',
    fax: '+49 30 654321',
    email: 'sales@acme.test',
    contact: 'Jo Doe',
    url: 'https://acme.test',
    notes: 'Net 30.',
    image_url: '/app/suppliers/m1/image',
};
const chrome = {
    title: 'Edit supplier',
    breadcrumbs: [],
    eyebrow: { label: 'Suppliers', href: '/app/suppliers' },
    cancelHref: '/app/suppliers',
};
const countryOptions = [{ value: 'DE', label: 'Germany' }];
const renderForm = (props: Partial<React.ComponentProps<typeof SupplierForm>> = {}) =>
    render(<SupplierForm {...chrome} countryOptions={countryOptions} submitUrl="/app/suppliers" method="post" {...props} />);
const renderEdit = () => renderForm({ initial, submitUrl: '/app/suppliers/m1', method: 'put' });

describe('SupplierForm on the form page', () => {
    beforeEach(() => {
        post.mockClear(); transform.mockClear(); reset.mockClear();
        formState.processing = false; formState.isDirty = false; formState.errors = {};
    });

    it('renders every field', () => {
        renderForm();
        for (const label of ['Name', 'Website', 'Image', 'Address line 2', 'ZIP', 'City', 'State', 'Country', 'Contact person', 'Email', 'Phone', 'Fax', 'Notes']) {
            expect(screen.getByLabelText(new RegExp(`^${label}`))).toBeInTheDocument();
        }
        expect(screen.getByLabelText('Address')).toBeInTheDocument();
    });

    it('prefills from the given record', () => {
        renderEdit();
        expect(screen.getByLabelText(/^Name/)).toHaveValue('Acme');
        expect(screen.getByLabelText(/^Website/)).toHaveValue('https://acme.test');
        expect(screen.getByLabelText(/^City/)).toHaveValue('Berlin');
        expect(screen.getByLabelText(/^Email/)).toHaveValue('sales@acme.test');
        expect(screen.getByLabelText(/^Notes/)).toHaveValue('Net 30.');
    });

    it('shows the stored logo', () => {
        const { container } = renderEdit();
        expect(container.querySelector('img')).toHaveAttribute('src', '/app/suppliers/m1/image');
    });

    it('starts empty when creating', () => {
        const { container } = renderForm();
        expect(screen.getByLabelText(/^Name/)).toHaveValue('');
        expect(container.querySelector('img')).toBeNull();
    });

    it('has one Save and the section headings', () => {
        renderForm();
        expect(screen.getAllByRole('button', { name: 'Save' })).toHaveLength(1);
        for (const name of ['General', 'Address', 'Contact', 'Notes']) {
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
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/suppliers');
        unmount();
        renderEdit();
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/suppliers');
    });

    it('sends the removal of the stored image', () => {
        const { container } = renderEdit();
        expect(container.querySelector('img')).not.toBeNull();
        fireEvent.click(screen.getByRole('button', { name: /remove/i }));
        expect(container.querySelector('img')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(post).toHaveBeenCalledWith('/app/suppliers/m1', { forceFormData: true });
        const apply = transform.mock.calls[0][0] as (d: Record<string, unknown>) => Record<string, unknown>;
        expect(apply(formState.data)).toMatchObject({ _method: 'put', remove_image: '1' });
    });

    it('discards changes', () => {
        formState.isDirty = true;
        renderForm();
        fireEvent.click(screen.getByRole('button', { name: 'Discard' }));
        expect(reset).toHaveBeenCalledTimes(1);
    });
});

describe('Supplier create and edit pages', () => {
    it('the create page shows the title and links the eyebrow to the list', async () => {
        const { default: Create } = await import('../create');
        render(<Create countryOptions={countryOptions} />);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('New supplier');
        expect(screen.getAllByRole('link').some((a) => a.getAttribute('href') === '/app/suppliers' && a.textContent?.includes('Suppliers'))).toBe(true);
    });

    it('the edit page shows the title and the record name in the eyebrow', async () => {
        const { default: Edit } = await import('../edit');
        render(<Edit supplier={initial} countryOptions={countryOptions} />);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Edit supplier');
        const eyebrow = screen.getAllByRole('link').find((a) => a.getAttribute('href') === '/app/suppliers' && a.textContent?.includes('Acme'));
        expect(eyebrow).toBeDefined();
    });
});

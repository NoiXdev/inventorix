import { render, screen, fireEvent } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const post = vi.fn();
const transform = vi.fn();
const reset = vi.fn();
const formState = vi.hoisted(() => ({ processing: false, isDirty: false, errors: {} as Record<string, string>, data: {} as Record<string, unknown> }));
vi.mock('@inertiajs/react', async () => {
    const { useState } = await import('react');
    return {
        usePage: () => ({ url: '/app/manufacturers/create', props: { auth: { user: null, can: {} } } }),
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

import { ManufacturerForm } from '../manufacturer-form';

beforeAll(() => {
    URL.createObjectURL = vi.fn(() => 'blob:preview');
    URL.revokeObjectURL = vi.fn();
});

const initial = {
    id: 'm1',
    name: 'Acme',
    url: 'https://acme.test',
    support_url: 'https://acme.test/support',
    warranty_lookup_url: 'https://acme.test/warranty',
    support_phone: '+49 30 123456',
    support_email: 'support@acme.test',
    notes: 'Contract to 2027.',
    image_url: '/app/manufacturers/m1/image',
};
const chrome = {
    title: 'Edit manufacturer',
    breadcrumbs: [],
    eyebrow: { label: 'Manufacturers', href: '/app/manufacturers' },
    cancelHref: '/app/manufacturers',
};

const renderForm = (props: Partial<React.ComponentProps<typeof ManufacturerForm>> = {}) =>
    render(<ManufacturerForm {...chrome} submitUrl="/app/manufacturers" method="post" {...props} />);
const renderEdit = () => renderForm({ initial, submitUrl: '/app/manufacturers/m1', method: 'put' });

describe('ManufacturerForm on the form page', () => {
    beforeEach(() => {
        post.mockClear(); transform.mockClear(); reset.mockClear();
        formState.processing = false; formState.isDirty = false; formState.errors = {};
    });

    it('renders every field', () => {
        renderForm();
        for (const label of ['Name', 'Logo', 'Website', 'Support page', 'Warranty lookup', 'Phone', 'Email', 'Notes']) {
            expect(screen.getByLabelText(new RegExp(`^${label}`))).toBeInTheDocument();
        }
    });

    it('prefills from the given record', () => {
        renderEdit();
        expect(screen.getByLabelText(/^Name/)).toHaveValue('Acme');
        expect(screen.getByLabelText(/^Website/)).toHaveValue('https://acme.test');
        expect(screen.getByLabelText(/^Warranty lookup/)).toHaveValue('https://acme.test/warranty');
        expect(screen.getByLabelText(/^Email/)).toHaveValue('support@acme.test');
        expect(screen.getByLabelText(/^Notes/)).toHaveValue('Contract to 2027.');
    });

    it('shows the stored logo', () => {
        const { container } = renderEdit();
        expect(container.querySelector('img')).toHaveAttribute('src', '/app/manufacturers/m1/image');
    });

    it('starts empty when creating', () => {
        const { container } = renderForm();
        expect(screen.getByLabelText(/^Name/)).toHaveValue('');
        expect(container.querySelector('img')).toBeNull();
    });

    it('has one Save and the section headings', () => {
        renderForm();
        expect(screen.getAllByRole('button', { name: 'Save' })).toHaveLength(1);
        for (const name of ['General', 'Links', 'Support contact', 'Notes']) {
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
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/manufacturers');
        unmount();
        renderEdit();
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/manufacturers');
    });

    it('sends the removal of the stored image', () => {
        const { container } = renderEdit();
        expect(container.querySelector('img')).not.toBeNull();
        fireEvent.click(screen.getByRole('button', { name: /remove/i }));
        expect(container.querySelector('img')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(post).toHaveBeenCalledWith('/app/manufacturers/m1', { forceFormData: true });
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

describe('Manufacturer create and edit pages', () => {
    it('the create page shows the title and links the eyebrow to the list', async () => {
        const { default: Create } = await import('../create');
        render(<Create />);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('New manufacturer');
        expect(screen.getAllByRole('link').some((a) => a.getAttribute('href') === '/app/manufacturers' && a.textContent?.includes('Manufacturers'))).toBe(true);
    });

    it('the edit page shows the title and the record name in the eyebrow', async () => {
        const { default: Edit } = await import('../edit');
        render(<Edit manufacturer={initial} />);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Edit manufacturer');
        const eyebrow = screen.getAllByRole('link').find((a) => a.getAttribute('href') === '/app/manufacturers' && a.textContent?.includes('Acme'));
        expect(eyebrow).toBeDefined();
    });
});

import { render, screen, fireEvent } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const post = vi.fn();
const transform = vi.fn();
const reset = vi.fn();
const formState = vi.hoisted(() => ({ processing: false, isDirty: false, errors: {} as Record<string, string>, data: {} as Record<string, unknown> }));
vi.mock('@inertiajs/react', async () => {
    const { useState } = await import('react');
    return {
        usePage: () => ({ url: '/app/categories/create', props: { auth: { user: null, can: {} } } }),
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

import { CategoryForm } from '../category-form';

beforeAll(() => {
    URL.createObjectURL = vi.fn(() => 'blob:preview');
    URL.revokeObjectURL = vi.fn();
});

const typeOptions = [{ value: 'asset', label: 'Asset' }, { value: 'license', label: 'License' }];
const initial = {
    id: 'c1',
    name: 'Laptops',
    category_type: 'asset',
    eula_text: 'Handle with care.',
    use_default_eula: false,
    require_acceptance: true,
    alert_on_response: false,
    checkin_email: true,
    notes: 'Mobile devices.',
    image_url: '/app/categories/c1/image',
};
const chrome = {
    title: 'Edit category',
    breadcrumbs: [],
    eyebrow: { label: 'Categories', href: '/app/categories' },
    cancelHref: '/app/categories',
};

const renderForm = (props: Partial<React.ComponentProps<typeof CategoryForm>> = {}) =>
    render(<CategoryForm {...chrome} typeOptions={typeOptions} submitUrl="/app/categories" method="post" {...props} />);
const renderEdit = (over: Partial<typeof initial> = {}) =>
    renderForm({ initial: { ...initial, ...over }, submitUrl: '/app/categories/c1', method: 'put' });

describe('CategoryForm on the form page', () => {
    beforeEach(() => {
        post.mockClear(); transform.mockClear(); reset.mockClear();
        formState.processing = false; formState.isDirty = false; formState.errors = {};
    });

    it('renders every field', () => {
        renderForm();
        for (const label of ['Name', 'Type', 'Image', 'Notes', 'EULA']) {
            expect(screen.getAllByLabelText(new RegExp(`^${label}`)).length).toBeGreaterThan(0);
        }
        expect(screen.getAllByRole('switch')).toHaveLength(4);
    });

    it('prefills from the given record', () => {
        renderEdit();
        expect(screen.getByLabelText(/^Name/)).toHaveValue('Laptops');
        expect(screen.getByLabelText(/^Notes/)).toHaveValue('Mobile devices.');
        expect(screen.getByLabelText(/^EULA/)).toHaveValue('Handle with care.');
    });

    it('shows the stored image', () => {
        const { container } = renderEdit();
        expect(container.querySelector('img')).toHaveAttribute('src', '/app/categories/c1/image');
    });

    it('starts empty when creating', () => {
        const { container } = renderForm();
        expect(screen.getByLabelText(/^Name/)).toHaveValue('');
        expect(container.querySelector('img')).toBeNull();
    });

    it('has one Save and the section headings', () => {
        renderForm();
        expect(screen.getAllByRole('button', { name: 'Save' })).toHaveLength(1);
        for (const name of ['General', 'Acceptance & EULA', 'Notes']) {
            expect(screen.getByRole('heading', { name })).toBeInTheDocument();
        }
    });

    it('spans the wide controls', () => {
        renderForm();
        expect(screen.getByLabelText(/^Name/).closest('.md\\:col-span-2')).not.toBeNull();
        expect(screen.getByLabelText(/^Notes/).closest('.md\\:col-span-2')).not.toBeNull();
    });

    it('shows the EULA text only without the default EULA', () => {
        const { unmount } = renderEdit({ use_default_eula: false });
        const area = screen.getByLabelText(/^EULA/);
        expect(area.closest('.md\\:col-span-2')).not.toBeNull();
        unmount();
        renderEdit({ use_default_eula: true });
        expect(screen.queryByLabelText(/^EULA/)).toBeNull();
    });

    it('cancels to the list', () => {
        const { unmount } = renderForm();
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/categories');
        unmount();
        renderEdit();
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/categories');
    });

    it('sends the removal of the stored image', () => {
        const { container } = renderEdit();
        expect(container.querySelector('img')).not.toBeNull();
        fireEvent.click(screen.getByRole('button', { name: /remove/i }));
        expect(container.querySelector('img')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(post).toHaveBeenCalledWith('/app/categories/c1', { forceFormData: true });
        const apply = transform.mock.calls[0][0] as (d: Record<string, unknown>) => Record<string, unknown>;
        expect(apply(formState.data)).toMatchObject({ _method: 'put', remove_image: '1', require_acceptance: '1', alert_on_response: '0', use_default_eula: '0' });
    });

    it('discards changes', () => {
        formState.isDirty = true;
        renderForm();
        fireEvent.click(screen.getByRole('button', { name: 'Discard' }));
        expect(reset).toHaveBeenCalledTimes(1);
    });
});

describe('Category create and edit pages', () => {
    it('the create page shows the title and links the eyebrow to the list', async () => {
        const { default: Create } = await import('../create');
        render(<Create typeOptions={typeOptions} />);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('New category');
        expect(screen.getAllByRole('link').some((a) => a.getAttribute('href') === '/app/categories' && a.textContent?.includes('Categories'))).toBe(true);
    });

    it('the edit page shows the title and the record name in the eyebrow', async () => {
        const { default: Edit } = await import('../edit');
        render(<Edit category={initial} typeOptions={typeOptions} />);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Edit category');
        const eyebrow = screen.getAllByRole('link').find((a) => a.getAttribute('href') === '/app/categories' && a.textContent?.includes('Laptops'));
        expect(eyebrow).toBeDefined();
    });
});

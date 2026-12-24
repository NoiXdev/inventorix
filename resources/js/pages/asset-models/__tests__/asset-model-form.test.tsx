import { render, screen, fireEvent } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const post = vi.fn();
const transform = vi.fn();
const reset = vi.fn();
const formState = vi.hoisted(() => ({ processing: false, isDirty: false, errors: {} as Record<string, string>, data: {} as Record<string, unknown> }));
vi.mock('@inertiajs/react', async () => {
    const { useState } = await import('react');
    return {
        usePage: () => ({ url: '/app/asset-models/create', props: { auth: { user: null, can: {} } } }),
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

import { AssetModelForm } from '../asset-model-form';

beforeAll(() => {
    URL.createObjectURL = vi.fn(() => 'blob:preview');
    URL.revokeObjectURL = vi.fn();
});

const options = {
    manufacturerOptions: [{ value: 'mf1', label: 'Acme' }],
    categoryOptions: [{ value: 'c1', label: 'Laptops' }],
    depreciationOptions: [{ value: 'd1', label: 'Straight line' }],
    fieldsetOptions: [{ value: 'f1', label: 'Standard' }],
};
const initial = {
    id: 'am1',
    name: 'ThinkBook 14',
    manufacturer_id: 'mf1',
    model_number: 'TB-14',
    category_id: 'c1',
    depreciation_id: 'd1',
    fieldset_id: 'f1',
    eol: 36,
    min_amt: 2,
    require_serial: true,
    requestable: false,
    notes: 'Standard laptop.',
    image_url: '/app/asset-models/am1/image',
};
const chrome = {
    title: 'Edit asset model',
    breadcrumbs: [],
    eyebrow: { label: 'Asset models', href: '/app/asset-models' },
    cancelHref: '/app/asset-models',
};

const renderForm = (props: Partial<React.ComponentProps<typeof AssetModelForm>> = {}) =>
    render(<AssetModelForm {...chrome} {...options} submitUrl="/app/asset-models" method="post" {...props} />);
const renderEdit = () => renderForm({ initial, submitUrl: '/app/asset-models/am1', method: 'put' });

describe('AssetModelForm on the form page', () => {
    beforeEach(() => {
        post.mockClear(); transform.mockClear(); reset.mockClear();
        formState.processing = false; formState.isDirty = false; formState.errors = {};
    });

    it('renders every field', () => {
        renderForm();
        for (const label of ['Name', 'Manufacturer', 'Model number', 'Category', 'Image', 'Depreciation', 'End of life', 'Fieldset', 'Require serial number', 'Requestable', 'Notes']) {
            expect(screen.getByLabelText(new RegExp(`^${label}`))).toBeInTheDocument();
        }
    });

    it('prefills from the given record', () => {
        renderEdit();
        expect(screen.getByLabelText(/^Name/)).toHaveValue('ThinkBook 14');
        expect(screen.getByLabelText(/^Model number/)).toHaveValue('TB-14');
        expect(screen.getByLabelText(/^End of life/)).toHaveValue(36);
        expect(screen.getByLabelText(/^Notes/)).toHaveValue('Standard laptop.');
        expect(screen.getByLabelText(/^Manufacturer/)).toHaveTextContent('Acme');
        expect(screen.getByLabelText(/^Category/)).toHaveTextContent('Laptops');
    });

    it('shows the stored image', () => {
        const { container } = renderEdit();
        expect(container.querySelector('img')).toHaveAttribute('src', '/app/asset-models/am1/image');
    });

    it('starts empty when creating', () => {
        const { container } = renderForm();
        expect(screen.getByLabelText(/^Name/)).toHaveValue('');
        expect(container.querySelector('img')).toBeNull();
    });

    it('has one Save and the section headings', () => {
        renderForm();
        expect(screen.getAllByRole('button', { name: 'Save' })).toHaveLength(1);
        for (const name of ['General', 'Lifecycle & stock', 'Options', 'Notes']) {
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
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/asset-models');
        unmount();
        renderEdit();
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/asset-models');
    });

    it('sends the removal of the stored image', () => {
        const { container } = renderEdit();
        expect(container.querySelector('img')).not.toBeNull();
        fireEvent.click(screen.getByRole('button', { name: /remove/i }));
        expect(container.querySelector('img')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(post).toHaveBeenCalledWith('/app/asset-models/am1', { forceFormData: true });
        const apply = transform.mock.calls[0][0] as (d: Record<string, unknown>) => Record<string, unknown>;
        expect(apply(formState.data)).toMatchObject({ _method: 'put', remove_image: '1', require_serial: '1', requestable: '0' });
    });

    it('discards changes', () => {
        formState.isDirty = true;
        renderForm();
        fireEvent.click(screen.getByRole('button', { name: 'Discard' }));
        expect(reset).toHaveBeenCalledTimes(1);
    });
});

describe('Asset model create and edit pages', () => {
    it('the create page shows the title and links the eyebrow to the list', async () => {
        const { default: Create } = await import('../create');
        render(<Create {...options} />);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('New asset model');
        expect(screen.getAllByRole('link').some((a) => a.getAttribute('href') === '/app/asset-models' && a.textContent?.includes('Asset models'))).toBe(true);
    });

    it('the edit page keeps the option props and shows the record name in the eyebrow', async () => {
        const { default: Edit } = await import('../edit');
        render(<Edit assetModel={initial} {...options} />);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Edit asset model');
        expect(screen.getByLabelText(/^Manufacturer/)).toHaveTextContent('Acme');
        const eyebrow = screen.getAllByRole('link').find((a) => a.getAttribute('href') === '/app/asset-models' && a.textContent?.includes('ThinkBook 14'));
        expect(eyebrow).toBeDefined();
    });
});

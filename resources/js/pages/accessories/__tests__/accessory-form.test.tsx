import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const post = vi.fn();
const transform = vi.fn();
const reset = vi.fn();
const formState = vi.hoisted(() => ({ processing: false, isDirty: false, errors: {} as Record<string, string> }));
vi.mock('@inertiajs/react', () => ({
    usePage: () => ({ url: '/app/accessories/a1/edit', props: { auth: { user: null, can: {} } } }),
    Link: ({ children, href, className }: any) => <a href={href} className={className}>{children}</a>,
    useForm: (initial: Record<string, unknown>) => {
        const data: Record<string, unknown> = { ...initial };
        return {
            data,
            setData: (k: string, v: unknown) => { data[k] = v; },
            transform: (fn: unknown) => transform(fn),
            post: (...a: unknown[]) => post(...a),
            reset: () => reset(),
            processing: formState.processing,
            isDirty: formState.isDirty,
            errors: formState.errors,
        };
    },
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ children }: any) => <div>{children}</div>,
}));

import { AccessoryForm, type AccessoryInitial } from '../accessory-form';

const options = { categoryOptions: [], manufacturerOptions: [], supplierOptions: [], locationOptions: [] };
const initial: AccessoryInitial = {
    id: 'a1', name: 'Headset', category_id: null, manufacturer_id: null, model_number: null, location_id: null,
    default_supplier_id: null, qty: 4, min_amt: null, default_purchase_cost: null, requestable: false, archived: false,
    notes: null, image_url: null,
};
const chrome = {
    title: 'Edit accessory',
    breadcrumbs: [],
    eyebrow: { label: 'Accessories · Headset', href: '/app/accessories/a1' },
    cancelHref: '/app/accessories/a1',
};
const renderForm = (props: Partial<React.ComponentProps<typeof AccessoryForm>> = {}) =>
    render(<AccessoryForm {...chrome} initial={initial} options={options} submitUrl="/app/accessories/a1" method="put" {...props} />);

describe('AccessoryForm on the form page', () => {
    beforeEach(() => {
        post.mockClear(); transform.mockClear(); reset.mockClear();
        formState.processing = false; formState.isDirty = false; formState.errors = {};
    });

    it('submits through the save bar with form data', () => {
        renderForm();
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(post).toHaveBeenCalledWith('/app/accessories/a1', { forceFormData: true });
        const apply = transform.mock.calls[0][0] as (d: Record<string, unknown>) => Record<string, unknown>;
        expect(apply({ requestable: true, archived: false, remove_image: false })).toMatchObject({ _method: 'put', requestable: '1', archived: '0' });
    });

    it('has exactly one submit button', () => {
        renderForm();
        expect(screen.getAllByRole('button').filter((b) => b.getAttribute('type') === 'submit')).toHaveLength(1);
    });

    it('renders the four sections as headings', () => {
        renderForm();
        for (const name of ['General', 'Stock', 'Purchasing', 'Notes']) {
            expect(screen.getByRole('heading', { name })).toBeInTheDocument();
        }
    });

    it('cancel links to the accessory on edit, to the list on create', () => {
        const { unmount } = renderForm();
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/accessories/a1');
        unmount();
        renderForm({ initial: undefined, cancelHref: '/app/accessories', submitUrl: '/app/accessories', method: 'post' });
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/accessories');
    });

    it('Discard resets the form', () => {
        formState.isDirty = true;
        renderForm();
        fireEvent.click(screen.getByRole('button', { name: 'Discard' }));
        expect(reset).toHaveBeenCalledTimes(1);
    });

    it('spans the wide controls over both columns', () => {
        renderForm();
        expect(screen.getByLabelText(/^Name/).closest('.md\\:col-span-2')).not.toBeNull();
    });
});

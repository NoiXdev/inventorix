import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const post = vi.fn();
const put = vi.fn();
const reset = vi.fn();
const formState = vi.hoisted(() => ({ processing: false, isDirty: false, errors: {} as Record<string, string> }));
vi.mock('@inertiajs/react', () => ({
    usePage: () => ({ url: '/app/licenses/l1/edit', props: { auth: { user: null, can: {} } } }),
    Link: ({ children, href, className }: any) => <a href={href} className={className}>{children}</a>,
    useForm: (initial: Record<string, unknown>) => {
        const data: Record<string, unknown> = { ...initial };
        return {
            data,
            setData: (k: string, v: unknown) => { data[k] = v; },
            post: (...a: unknown[]) => post(...a),
            put: (...a: unknown[]) => put(...a),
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

import { LicenseForm, type LicenseInitial } from '../license-form';

const options = { categoryOptions: [], manufacturerOptions: [], supplierOptions: [], depreciationOptions: [] };
const initial: LicenseInitial = {
    id: 'l1', name: 'CAD Suite', product_key: null, seats: 3, category_id: null, manufacturer_id: null, supplier_id: null,
    depreciation_id: null, licensed_to_name: null, licensed_to_email: null, reassignable: true, maintained: false,
    requestable: false, purchase_date: null, purchase_cost: null, order_number: null, purchase_order: null,
    expiration_date: null, termination_date: null, min_amt: null, notes: null,
};
const chrome = {
    title: 'Edit CAD Suite',
    breadcrumbs: [],
    eyebrow: { label: 'Licenses · CAD Suite', href: '/app/licenses/l1' },
    cancelHref: '/app/licenses/l1',
};
const renderForm = (props: Partial<React.ComponentProps<typeof LicenseForm>> = {}) =>
    render(<LicenseForm {...chrome} initial={initial} options={options} submitUrl="/app/licenses/l1" method="put" {...props} />);

describe('LicenseForm on the form page', () => {
    beforeEach(() => {
        post.mockClear(); put.mockClear(); reset.mockClear();
        formState.processing = false; formState.isDirty = false; formState.errors = {};
    });

    it('submits through the save bar: put on edit, post on create', () => {
        const { unmount } = renderForm();
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(put).toHaveBeenCalledWith('/app/licenses/l1');
        expect(post).not.toHaveBeenCalled();
        unmount();
        renderForm({ initial: undefined, cancelHref: '/app/licenses', submitUrl: '/app/licenses', method: 'post' });
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(post).toHaveBeenCalledWith('/app/licenses');
    });

    it('has exactly one submit button', () => {
        renderForm();
        expect(screen.getAllByRole('button').filter((b) => b.getAttribute('type') === 'submit')).toHaveLength(1);
    });

    it('renders the three sections as headings', () => {
        renderForm();
        for (const name of ['General', 'Purchasing and term', 'Notes']) {
            expect(screen.getByRole('heading', { name })).toBeInTheDocument();
        }
    });

    it('edit cancels to the license, create to the list', () => {
        const { unmount } = renderForm();
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/licenses/l1');
        unmount();
        renderForm({ initial: undefined, cancelHref: '/app/licenses', submitUrl: '/app/licenses', method: 'post' });
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/licenses');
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
        expect(screen.getByLabelText(/^Notes/).closest('.md\\:col-span-2')).not.toBeNull();
    });
});

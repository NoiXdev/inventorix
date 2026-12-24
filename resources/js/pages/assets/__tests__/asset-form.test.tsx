import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const submit = vi.fn();
const reset = vi.fn();
const clearErrors = vi.fn();
const formState = vi.hoisted(() => ({ processing: false, isDirty: false, errors: {} as Record<string, string> }));
vi.mock('@inertiajs/react', () => ({
    usePage: () => ({ url: '/app/assets/a1/edit', props: {} }),
    Link: ({ children, href, className }: any) => <a href={href} className={className}>{children}</a>,
    useForm: (initial: Record<string, unknown>) => {
        const data: Record<string, unknown> = { ...initial };
        return {
            data,
            setData: (k: string, v: unknown) => { data[k] = v; },
            submit: (...a: unknown[]) => submit(...a),
            post: (...a: unknown[]) => submit(...a),
            put: (...a: unknown[]) => submit(...a),
            transform: () => undefined,
            reset: () => reset(),
            clearErrors: () => clearErrors(),
            processing: formState.processing,
            isDirty: formState.isDirty,
            errors: formState.errors,
        };
    },
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ children }: any) => <div>{children}</div>,
}));

import { AssetForm, type AssetOptions } from '../asset-form';

const options: AssetOptions = {
    statusOptions: [{ value: 's-in-use', label: 'In use' }],
    locationOptions: [],
    rtdLocationOptions: [],
    supplierOptions: [],
    modelOptions: [],
    assigneeOptions: { user: [{ value: 'p1', label: 'Ada Lovelace' }], location: [], asset: [] },
    userCreateUrl: '/app/users/quick',
};

const assignedToUser = {
    id: 'a1', name: null, asset_tag: null, status_id: 's-in-use', model_id: null, serial: null,
    assignee_type: 'user' as const, assignee_id: 'p1', location_id: null, rtd_location_id: null, supplier_id: null,
    purchase_date: null, purchase_cost: '', order_number: null, warranty_months: null,
    asset_eol_date: null, eol_explicit: false, depreciate: null, physical: true, requestable: false, byod: null, archived: null,
    expected_checkin: null, last_audit_date: null, next_audit_date: null, notes: null, image_url: null, tags: [],
};

const chrome = {
    title: 'Edit asset',
    breadcrumbs: [],
    eyebrow: { label: 'Assets · TAG-1', href: '/app/assets/a1' },
    cancelHref: '/app/assets/a1',
};
describe('AssetForm layout', () => {
    it('lets the name span both columns of the general section', () => {
        render(<AssetForm {...chrome} initial={assignedToUser} options={options} submitUrl="/app/assets/a1" method="put" />);
        expect(screen.getByLabelText('Name').closest('.md\\:col-span-2')).not.toBeNull();
    });
});

describe('AssetForm assignee field', () => {
    it('renders a user assignee as a UserPicker with an inline create action', () => {
        render(<AssetForm {...chrome} initial={assignedToUser} options={options} submitUrl="/app/assets/a1" method="put" />);
        expect(screen.getByText('Assigned to')).toBeInTheDocument();
        // The UserPicker's in-field "+" create action is present.
        expect(screen.getByRole('button', { name: 'Create new user' })).toBeInTheDocument();
    });

    it('opens the create dialog from the user picker without submitting the form', () => {
        render(<AssetForm {...chrome} initial={assignedToUser} options={options} submitUrl="/app/assets/a1" method="put" />);
        fireEvent.click(screen.getByRole('button', { name: 'Create new user' }));
        expect(screen.getByLabelText(/first name/i)).toBeInTheDocument();
        expect(submit).not.toHaveBeenCalled();
    });

    it('shows the assignee read-only when editing (it changes through check-out/-in)', () => {
        render(<AssetForm {...chrome} initial={{ ...assignedToUser, assignee_name: 'Ada Lovelace' }} options={{ ...options, assigneeOptions: null }}
            submitUrl="/app/assets/a1" method="put" />);
        expect(screen.getByText('User: Ada Lovelace')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Create new user' })).not.toBeInTheDocument();
    });
});

const renderForm = (props: Partial<React.ComponentProps<typeof AssetForm>> = {}) =>
    render(<AssetForm {...chrome} initial={assignedToUser} options={options} submitUrl="/app/assets/a1" method="put" {...props} />);

describe('AssetForm on the form page', () => {
    beforeEach(() => {
        submit.mockClear(); reset.mockClear(); clearErrors.mockClear();
        formState.processing = false; formState.isDirty = false; formState.errors = {};
    });

    it('submits through the save bar to the same URL', () => {
        renderForm();
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(submit).toHaveBeenCalledTimes(1);
        expect(submit.mock.calls[0][0]).toBe('/app/assets/a1');
    });

    it('has exactly one submit button', () => {
        renderForm();
        const submits = screen.getAllByRole('button').filter((b) => b.getAttribute('type') === 'submit');
        expect(submits).toHaveLength(1);
    });

    it('renders the sections as headings', () => {
        renderForm({ initial: undefined, options: { ...options, customFieldsByModel: {} }, submitUrl: '/app/assets', method: 'post' });
        for (const name of ['General', 'Assignment', 'Purchase & warranty', 'Lifecycle', 'Notes']) {
            expect(screen.getByRole('heading', { name })).toBeInTheDocument();
        }
    });

    it('cancels to the asset when editing and to the list when creating', () => {
        const { unmount } = renderForm();
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/assets/a1');
        unmount();
        renderForm({ initial: undefined, cancelHref: '/app/assets', submitUrl: '/app/assets', method: 'post' });
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/assets');
    });

    it('Cancel sends no data', () => {
        renderForm();
        fireEvent.click(screen.getByRole('link', { name: 'Cancel' }));
        expect(submit).not.toHaveBeenCalled();
    });

    it('Discard resets the form and clears its errors', () => {
        formState.isDirty = true;
        renderForm();
        fireEvent.click(screen.getByRole('button', { name: 'Discard' }));
        expect(reset).toHaveBeenCalledTimes(1);
        expect(clearErrors).toHaveBeenCalledTimes(1);
    });

    it('ignores a native submit (Enter in a field) while a save is running', () => {
        formState.processing = true;
        const { container } = renderForm();
        fireEvent.submit(container.querySelector('form')!);
        expect(submit).not.toHaveBeenCalled();
    });

    it('submits a native submit when idle', () => {
        const { container } = renderForm();
        fireEvent.submit(container.querySelector('form')!);
        expect(submit).toHaveBeenCalledTimes(1);
    });

    it('shows a generic message on the save bar when there are validation errors', () => {
        formState.isDirty = true;
        formState.errors = { name: 'The name is required.' };
        renderForm();
        expect(screen.getByText(/Some fields need your attention/)).toBeInTheDocument();
    });
});

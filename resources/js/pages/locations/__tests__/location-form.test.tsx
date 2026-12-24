import { render, screen, fireEvent } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const post = vi.fn();
const transform = vi.fn();
const reset = vi.fn();
const formState = vi.hoisted(() => ({ processing: false, isDirty: false, errors: {} as Record<string, string>, data: {} as Record<string, unknown> }));
vi.mock('@inertiajs/react', async () => {
    const { useState } = await import('react');
    return {
        usePage: () => ({ url: '/app/locations/create', props: { auth: { user: null, can: {} } } }),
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

import { LocationForm } from '../location-form';

beforeAll(() => {
    URL.createObjectURL = vi.fn(() => 'blob:preview');
    URL.revokeObjectURL = vi.fn();
});

const options = {
    parentOptions: [{ value: 'p1', label: 'HQ' }],
    managerOptions: [{ value: 'u1', label: 'Ada' }],
    countryOptions: [{ value: 'DE', label: 'Germany' }],
};
const initial = {
    id: 'l1',
    name: 'Berlin',
    parent_id: 'p1',
    manager_id: 'u1',
    address: 'Main St 1',
    address2: 'Floor 2',
    city: 'Berlin',
    state: 'BE',
    zip: '10115',
    country: 'DE',
    phone: '+49 30 123456',
    fax: '+49 30 654321',
    currency: 'EUR',
    ldap_ou: 'OU=Berlin,DC=example,DC=com',
    notes: 'Second floor only.',
    image_url: '/app/locations/l1/image',
};
const chrome = {
    title: 'Edit location',
    breadcrumbs: [],
    eyebrow: { label: 'Locations', href: '/app/locations' },
    cancelHref: '/app/locations',
};

const renderForm = (props: Partial<React.ComponentProps<typeof LocationForm>> = {}) =>
    render(<LocationForm {...chrome} options={options} submitUrl="/app/locations" method="post" {...props} />);
const renderEdit = () => renderForm({ initial, submitUrl: '/app/locations/l1', method: 'put' });

describe('LocationForm on the form page', () => {
    beforeEach(() => {
        post.mockClear(); transform.mockClear(); reset.mockClear();
        formState.processing = false; formState.isDirty = false; formState.errors = {};
    });

    it('renders every field', () => {
        renderForm();
        for (const label of ['Name', 'Parent location', 'Manager', 'Currency', 'Image', 'Address', 'Address line 2', 'ZIP', 'City', 'State', 'Country', 'Phone', 'Fax', 'LDAP OU', 'Notes']) {
            expect(screen.getAllByLabelText(new RegExp(`^${label}`)).length).toBeGreaterThan(0);
        }
    });

    it('prefills from the given record', () => {
        renderEdit();
        expect(screen.getByLabelText(/^Name/)).toHaveValue('Berlin');
        expect(screen.getByLabelText(/^Currency/)).toHaveValue('EUR');
        expect(screen.getByLabelText(/^LDAP OU/)).toHaveValue('OU=Berlin,DC=example,DC=com');
        expect(screen.getByLabelText(/^Notes/)).toHaveValue('Second floor only.');
    });

    it('shows the stored image', () => {
        const { container } = renderEdit();
        expect(container.querySelector('img')).toHaveAttribute('src', '/app/locations/l1/image');
    });

    it('starts empty when creating', () => {
        const { container } = renderForm();
        expect(screen.getByLabelText(/^Name/)).toHaveValue('');
        expect(container.querySelector('img')).toBeNull();
    });

    it('has one Save and the section headings', () => {
        renderForm();
        expect(screen.getAllByRole('button', { name: 'Save' })).toHaveLength(1);
        for (const name of ['General', 'Address', 'Directory', 'Notes']) {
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
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/locations');
        unmount();
        renderEdit();
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/locations');
    });

    it('sends the removal of the stored image', () => {
        const { container } = renderEdit();
        expect(container.querySelector('img')).not.toBeNull();
        fireEvent.click(screen.getByRole('button', { name: /remove/i }));
        expect(container.querySelector('img')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(post).toHaveBeenCalledWith('/app/locations/l1', { forceFormData: true });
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

describe('Location create and edit pages', () => {
    it('the create page shows the title and links the eyebrow to the list', async () => {
        const { default: Create } = await import('../create');
        render(<Create {...options} />);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('New location');
        expect(screen.getAllByRole('link').some((a) => a.getAttribute('href') === '/app/locations' && a.textContent?.includes('Locations'))).toBe(true);
    });

    it('the edit page shows the title and the record name in the eyebrow', async () => {
        const { default: Edit } = await import('../edit');
        render(<Edit location={initial} {...options} />);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Edit location');
        const eyebrow = screen.getAllByRole('link').find((a) => a.getAttribute('href') === '/app/locations' && a.textContent?.includes('Berlin'));
        expect(eyebrow).toBeDefined();
    });

    it('reads only the nav label without a name', async () => {
        const { default: Edit } = await import('../edit');
        render(<Edit location={{ ...initial, name: null }} {...options} />);
        const eyebrow = screen.getAllByRole('link').find((a) => a.getAttribute('href') === '/app/locations');
        expect(eyebrow?.textContent?.trim()).toBe('Locations');
    });
});

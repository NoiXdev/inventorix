import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const post = vi.fn();
const put = vi.fn();
const reset = vi.fn();
const formState = vi.hoisted(() => ({ processing: false, isDirty: false, errors: {} as Record<string, string> }));
vi.mock('@inertiajs/react', () => ({
    usePage: () => ({ url: '/app/kits/k1/edit', props: { auth: { user: null, can: {} } } }),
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

import { KitForm, type KitInitial } from '../kit-form';

const options = { modelOptions: [], licenseOptions: [], accessoryOptions: [], consumableOptions: [] };
const initial: KitInitial = { id: 'k1', name: 'New hire', notes: null, items: [{ type: 'model', id: 'm1', qty: 2 }] };
const chrome = {
    title: 'Edit kit',
    breadcrumbs: [],
    eyebrow: { label: 'Kits · New hire', href: '/app/kits/k1' },
    cancelHref: '/app/kits/k1',
};
const renderForm = (props: Partial<React.ComponentProps<typeof KitForm>> = {}) =>
    render(<KitForm {...chrome} initial={initial} options={options} submitUrl="/app/kits/k1" method="put" {...props} />);

describe('KitForm on the form page', () => {
    beforeEach(() => {
        post.mockClear(); put.mockClear(); reset.mockClear();
        formState.processing = false; formState.isDirty = false; formState.errors = {};
    });

    it('submits through the save bar', () => {
        renderForm();
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(put).toHaveBeenCalledWith('/app/kits/k1');
        expect(post).not.toHaveBeenCalled();
    });

    it('posts on create', () => {
        renderForm({ initial: undefined, method: 'post', submitUrl: '/app/kits', cancelHref: '/app/kits' });
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(post).toHaveBeenCalledWith('/app/kits');
    });

    it('has exactly one submit button and the two sections', () => {
        renderForm();
        expect(screen.getAllByRole('button').filter((b) => b.getAttribute('type') === 'submit')).toHaveLength(1);
        for (const name of ['General', 'Contents']) expect(screen.getByRole('heading', { name })).toBeInTheDocument();
        expect(screen.getAllByTestId('kit-line')).toHaveLength(1);
    });

    it('draws the contents editor full width', () => {
        renderForm();
        expect(screen.getByTestId('kit-line').parentElement).toHaveClass('md:col-span-2');
    });

    it('cancel links to the kit on edit, to the list on create', () => {
        const { unmount } = renderForm();
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/kits/k1');
        unmount();
        renderForm({ initial: undefined, cancelHref: '/app/kits', submitUrl: '/app/kits', method: 'post' });
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/kits');
    });

    it('spans the wide controls over both columns', () => {
        renderForm();
        expect(screen.getByLabelText(/^Name/).closest('.md\\:col-span-2')).not.toBeNull();
        expect(screen.getByLabelText(/^Notes/).closest('.md\\:col-span-2')).not.toBeNull();
    });
});

describe('Kit edit and create pages', () => {
    it('the edit page wires the eyebrow and the cancel link to the kit', async () => {
        const { default: EditKit } = await import('../edit');
        render(<EditKit kit={initial} {...options} />);
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/kits/k1');
        const crumb = screen.getAllByRole('link').find((a) => a.getAttribute('href') === '/app/kits/k1' && a.textContent?.includes('New hire'));
        expect(crumb).toBeDefined();
    });

    it('the create page cancels to the list', async () => {
        const { default: CreateKit } = await import('../create');
        render(<CreateKit {...options} />);
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/kits');
    });
});

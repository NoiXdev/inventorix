import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const submit = vi.fn();
const reset = vi.fn();
const formState = vi.hoisted(() => ({ processing: false, isDirty: false, errors: {} as Record<string, string>, data: {} as Record<string, unknown> }));
vi.mock('@inertiajs/react', async () => {
    const { useState } = await import('react');
    return {
        usePage: () => ({ url: '/app/depreciations/create', props: { auth: { user: null, can: {} } } }),
        Link: ({ children, href, className }: any) => <a href={href} className={className}>{children}</a>,
        useForm: (initial: Record<string, unknown>) => {
            const [data, setState] = useState<Record<string, unknown>>({ ...initial });
            formState.data = data;
            return {
                data,
                setData: (k: string | ((d: Record<string, unknown>) => Record<string, unknown>), v?: unknown) =>
                    setState((d) => (typeof k === 'function' ? { ...d, ...k(d) } : { ...d, [k]: v })),
                submit: (...a: unknown[]) => submit(...a),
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

import { DepreciationForm } from '../depreciation-form';

const typeOptions = [{ value: 'amount', label: 'Amount' }, { value: 'percentage', label: 'Percentage' }];
const initial = {
    id: 'd1',
    name: 'Straight line',
    months: 36,
    depreciation_min: '100',
    fiscal_year_start_month: 4,
    rate_multiplier: '1.5',
    depreciation_type: 'amount',
};
const chrome = {
    title: 'Edit depreciation',
    breadcrumbs: [],
    eyebrow: { label: 'Depreciations', href: '/app/depreciations' },
    cancelHref: '/app/depreciations',
};

const renderForm = (props: Partial<React.ComponentProps<typeof DepreciationForm>> = {}) =>
    render(<DepreciationForm {...chrome} typeOptions={typeOptions} submitUrl="/app/depreciations" method="post" {...props} />);
const renderEdit = (record = initial) => renderForm({ initial: record, submitUrl: '/app/depreciations/d1', method: 'put' });

describe('DepreciationForm on the form page', () => {
    beforeEach(() => {
        submit.mockClear(); reset.mockClear();
        formState.processing = false; formState.isDirty = false; formState.errors = {};
    });

    it('renders every field', () => {
        renderForm();
        for (const label of [/^Name/, /^Useful life/, /^Fiscal year starts in/, /^Rate multiplier/, /^Floor value type/, /^Floor value(?! type)/]) {
            expect(screen.getByLabelText(label)).toBeInTheDocument();
        }
    });

    it('prefills from the given record', () => {
        renderEdit();
        expect(screen.getByLabelText(/^Name/)).toHaveValue('Straight line');
        expect(screen.getByLabelText(/^Useful life/)).toHaveValue(36);
        expect(screen.getByLabelText(/^Rate multiplier/)).toHaveValue(1.5);
        expect(screen.getByLabelText(/^Fiscal year starts in/)).toHaveTextContent('April');
        expect(screen.getByLabelText(/^Floor value type/)).toHaveTextContent('Amount');
    });

    it('starts with the defaults when creating', () => {
        renderForm();
        expect(screen.getByLabelText(/^Name/)).toHaveValue('');
        expect(screen.getByLabelText(/^Rate multiplier/)).toHaveValue(1);
    });

    it('has one Save and the section headings', () => {
        renderForm();
        expect(screen.getAllByRole('button', { name: 'Save' })).toHaveLength(1);
        for (const name of ['General', 'Floor value']) {
            expect(screen.getByRole('heading', { name })).toBeInTheDocument();
        }
        expect(screen.getByText('The value an asset is never depreciated below.')).toBeInTheDocument();
    });

    it('spans only the name over both columns', () => {
        renderForm();
        expect(screen.getByLabelText(/^Name/).closest('.md\\:col-span-2')).not.toBeNull();
        expect(screen.getByLabelText(/^Useful life/).closest('.md\\:col-span-2')).toBeNull();
    });

    it('cancels to the list', () => {
        const { unmount } = renderForm();
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/depreciations');
        unmount();
        renderEdit();
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/depreciations');
    });

    it('submits through the given method and url', () => {
        const { container } = renderEdit();
        // happy-dom's step check trips over floating point in 0.01 steps and would swallow a click on Save.
        fireEvent.submit(container.querySelector('form')!);
        expect(submit).toHaveBeenCalledWith('put', '/app/depreciations/d1');
    });

    it('relabels and caps the floor value as a percentage', () => {
        const { unmount } = renderEdit();
        const amount = screen.getByLabelText(/^Floor value(?! type)(?! \()/);
        expect(amount).not.toHaveAttribute('max');
        expect(screen.queryByLabelText(/^Floor value \(%\)/)).toBeNull();
        unmount();

        renderEdit({ ...initial, depreciation_type: 'percentage' });
        const percent = screen.getByLabelText(/^Floor value \(%\)/);
        expect(percent).toHaveAttribute('max', '100');
    });

    it('discards changes', () => {
        formState.isDirty = true;
        renderForm();
        fireEvent.click(screen.getByRole('button', { name: 'Discard' }));
        expect(reset).toHaveBeenCalledTimes(1);
    });
});

describe('Depreciation create and edit pages', () => {
    it('the create page shows the title and links the eyebrow to the list', async () => {
        const { default: Create } = await import('../create');
        render(<Create typeOptions={typeOptions} />);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('New depreciation');
        expect(screen.getAllByRole('link').some((a) => a.getAttribute('href') === '/app/depreciations' && a.textContent?.includes('Depreciations'))).toBe(true);
    });

    it('the edit page shows the title and the record name in the eyebrow', async () => {
        const { default: Edit } = await import('../edit');
        render(<Edit depreciation={initial} typeOptions={typeOptions} />);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Edit depreciation');
        const eyebrow = screen.getAllByRole('link').find((a) => a.getAttribute('href') === '/app/depreciations' && a.textContent?.includes('Straight line'));
        expect(eyebrow).toBeDefined();
    });
});

import { useState } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const submit = vi.fn();
const page = vi.hoisted(() => ({ url: '/app/assets/bulk-edit', props: { auth: { user: null, can: {} } } as Record<string, unknown> }));
vi.mock('@inertiajs/react', () => ({
    usePage: () => page,
    useForm: <T extends Record<string, unknown>>(initial: T) => {
        const [data, setAll] = useState(initial);
        return {
            data,
            setData: (k: string, v: unknown) => setAll((d) => ({ ...d, [k]: v })),
            post: (...a: unknown[]) => submit('post', ...a, data),
            put: (...a: unknown[]) => submit('put', ...a, data),
            processing: false,
            errors: {},
        };
    },
    Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a>,
}));
// Like the real layout, the stand-in draws its own heading only while the page keeps the layout's header.
vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, actions, pageHeader = true, children }: { title: string; actions?: React.ReactNode; pageHeader?: boolean; children: React.ReactNode }) => (
        <div>{pageHeader && <><h1>{title}</h1>{actions}</>}{children}</div>
    ),
}));

import BulkEdit from '../bulk-edit';

const asset = (id: string, name: string, tag: string) =>
    ({ id, name, asset_tag: tag, serial: null, model_name: null, status_name: 'In Benutzung', assignee_name: 'Ada' });

describe('Bulk edit page', () => {
    beforeEach(() => submit.mockClear());

    const props = {
        availableAssets: [asset('a1', 'Laptop 1', 'INV-1'), asset('a2', 'Laptop 2', 'INV-2')],
        preselectedIds: ['a1', 'a2'], skipped: [], maxAssets: 500,
        statusOptions: [], modelOptions: [], locationOptions: [], supplierOptions: [],
    };

    it('sends only what was filled in, plus the cleared fields', () => {
        render(<BulkEdit {...props} />);
        fireEvent.change(screen.getByLabelText('Order number'), { target: { value: 'PO-7' } });
        fireEvent.click(screen.getByLabelText('Clear Notes'));
        fireEvent.click(screen.getByRole('button', { name: 'Update 2' }));

        const [method, url, data] = submit.mock.calls[0];
        expect([method, url]).toEqual(['put', '/app/assets/bulk-edit']);
        expect(data).toMatchObject({ asset_ids: ['a1', 'a2'], order_number: 'PO-7', notes: '', clear: ['notes'], status_id: '' });
    });

    it('clearing a field empties what was typed into it', () => {
        render(<BulkEdit {...props} />);
        fireEvent.change(screen.getByLabelText('Order number'), { target: { value: 'PO-7' } });
        fireEvent.click(screen.getByLabelText('Clear Order number'));
        fireEvent.click(screen.getByRole('button', { name: 'Update 2' }));

        expect(submit.mock.calls[0][2]).toMatchObject({ order_number: '', clear: ['order_number'] });
    });

    it('a cleared field cannot be typed into', () => {
        render(<BulkEdit {...props} />);
        fireEvent.click(screen.getByLabelText('Clear Order number'));
        expect(screen.getByLabelText('Order number')).toBeDisabled();
    });

    it('shows the title once, as the page heading', () => {
        render(<BulkEdit {...props} />);
        expect(screen.getAllByRole('heading', { level: 1, name: 'Bulk edit' })).toHaveLength(1);
    });

    it('cannot submit without assets or with more than maxAssets', () => {
        const { unmount } = render(<BulkEdit {...props} preselectedIds={[]} />);
        expect(screen.getByRole('button', { name: /^Update/ })).toBeDisabled();
        fireEvent.submit(screen.getByRole('button', { name: /^Update/ }).closest('form')!);
        unmount();
        render(<BulkEdit {...props} maxAssets={1} />);
        expect(screen.getByRole('button', { name: 'Update 2' })).toBeDisabled();
        fireEvent.submit(screen.getByRole('button', { name: 'Update 2' }).closest('form')!);
        expect(submit).not.toHaveBeenCalled();
    });

    it('cancels to the asset list', () => {
        render(<BulkEdit {...props} />);
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/assets');
    });

    it('draws the Assets section and the changes section as headings', () => {
        render(<BulkEdit {...props} />);
        expect(screen.getByRole('heading', { level: 2, name: 'Assets' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Changes' })).toBeInTheDocument();
    });

    it('shows who has each asset', () => {
        render(<BulkEdit {...props} />);
        expect(screen.getAllByText('Ada')).toHaveLength(2);
    });
});

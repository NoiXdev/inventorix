import { useState } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const submit = vi.fn();
const page = vi.hoisted(() => ({ url: '/app/assets/bulk-checkin', props: { auth: { user: null, can: {} } } as Record<string, unknown> }));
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

import BulkCheckin from '../bulk-checkin';

const asset = (id: string, name: string, tag: string) =>
    ({ id, name, asset_tag: tag, serial: null, model_name: null, status_name: 'In Benutzung', assignee_name: 'Ada' });

const base = {
    availableAssets: [asset('a1', 'Laptop 1', 'INV-1'), asset('a2', 'Laptop 2', 'INV-2')],
    preselectedIds: ['a1'], skipped: [], maxAssets: 500,
    statusOptions: [{ value: 's-store', label: 'Lager' }], locationOptions: [], checkinStatusId: 's-store',
};

describe('Bulk check-in page', () => {
    beforeEach(() => submit.mockClear());

    it('shows the title once, as the page heading', () => {
        render(<BulkCheckin {...base} />);
        expect(screen.getAllByRole('heading', { level: 1, name: 'Bulk check-in' })).toHaveLength(1);
    });

    it('preselects storage and posts the selected assets through the task button', () => {
        render(<BulkCheckin {...base} />);
        fireEvent.click(screen.getByRole('button', { name: 'Check in 1' }));

        const [method, url, data] = submit.mock.calls[0];
        expect([method, url]).toEqual(['post', '/app/assets/bulk-checkin']);
        expect(data).toMatchObject({ asset_ids: ['a1'], status_id: 's-store', location_id: '' });
    });

    it('cannot submit without assets', () => {
        render(<BulkCheckin {...base} preselectedIds={[]} />);
        const button = screen.getByRole('button', { name: /^Check in/ });
        expect(button).toBeDisabled();
        fireEvent.submit(button.closest('form')!);
        expect(submit).not.toHaveBeenCalled();
    });

    it('cannot submit with more than maxAssets', () => {
        render(<BulkCheckin {...base} maxAssets={1} preselectedIds={['a1', 'a2']} />);
        const button = screen.getByRole('button', { name: 'Check in 2' });
        expect(button).toBeDisabled();
        fireEvent.submit(button.closest('form')!);
        expect(submit).not.toHaveBeenCalled();
    });

    it('cancels to the asset list', () => {
        render(<BulkCheckin {...base} />);
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/assets');
    });

    it('draws the Assets section and the check-in section as headings', () => {
        render(<BulkCheckin {...base} />);
        expect(screen.getByRole('heading', { level: 2, name: 'Assets' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Check in' })).toBeInTheDocument();
    });
});

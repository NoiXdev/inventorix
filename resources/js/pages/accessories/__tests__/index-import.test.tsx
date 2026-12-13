import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ can: {} as Record<string, boolean> }));
vi.mock('@inertiajs/react', () => ({
    usePage: () => ({ props: { auth: { user: null, can: h.can } } }),
    useForm: () => ({ data: { file: null }, setData: vi.fn(), post: vi.fn(), reset: vi.fn(), processing: false, errors: {} }),
    Link: ({ children, href, ...rest }: any) => <a href={href} {...rest}>{children}</a>,
    router: { delete: vi.fn(), get: vi.fn(), visit: vi.fn(), reload: vi.fn() },
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ actions, children }: { actions?: React.ReactNode; children: React.ReactNode }) => <div>{actions}{children}</div>,
}));

import AccessoriesIndex from '../index';
import { ConfirmProvider } from '@/hooks/use-confirm';

const meta = { current_page: 1, last_page: 1, per_page: 25, total: 0 } as never;
const cols = [{ name: 'name', required: true, help: '' }];
const options = { categoryOptions: [], manufacturerOptions: [], supplierOptions: [], locationOptions: [] };
const props = { ...options, accessories: { data: [], meta }, importColumns: cols } as any;

describe('AccessoriesIndex import button', () => {
    it('is offered with the import and accessories.create permissions', () => {
        h.can = { import: true, 'accessories.create': true };
        render(<><ConfirmProvider /><AccessoriesIndex {...props} /></>);
        expect(screen.getByRole('button', { name: 'Import' })).toBeInTheDocument();
    });

    it('is not offered with import but without accessories.create', () => {
        h.can = { import: true };
        render(<><ConfirmProvider /><AccessoriesIndex {...props} /></>);
        expect(screen.queryByRole('button', { name: 'Import' })).not.toBeInTheDocument();
    });

    it('is not offered without the import permission', () => {
        h.can = { 'accessories.create': true };
        render(<><ConfirmProvider /><AccessoriesIndex {...props} /></>);
        expect(screen.queryByRole('button', { name: 'Import' })).not.toBeInTheDocument();
    });
});

import { fireEvent, render, screen, within } from '@testing-library/react';
import { notify } from '@/lib/notify';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ can: {} as Record<string, boolean>, post: vi.fn(), del: vi.fn() }));

vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, actions, children }: { title: string; actions?: React.ReactNode; children: React.ReactNode }) => <div><h1>{title}</h1>{actions}{children}</div>,
}));
vi.mock('@inertiajs/react', () => ({ useForm: () => ({ data: { file: null }, setData: vi.fn(), post: vi.fn(), reset: vi.fn(), processing: false, errors: {} }), usePage: () => ({ props: { auth: { user: null, can: h.can } } }), Link: ({ children, href, ...rest }: any) => <a href={href} {...rest}>{children}</a>, router: { delete: h.del, get: vi.fn(), visit: vi.fn(), post: h.post } }));

import UsersIndex from '../index';
import { ConfirmProvider } from '@/hooks/use-confirm';

vi.mock('@/lib/notify', () => ({ notify: { error: vi.fn(), success: vi.fn() } }));

describe('UsersIndex', () => {
    beforeEach(() => {
        h.can = { 'users.edit': true, 'users.delete': true, 'users.create': true };
        h.post.mockClear();
        h.del.mockClear();
    });

    it('has one heading and the New user button in the header', () => {
        render(<UsersIndex users={{ data: [], meta: { current_page: 1, last_page: 1, per_page: 25, total: 0 } as never }} />);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByRole('link', { name: 'New user' })).toHaveAttribute('href', '/app/users/create');
    });

    it('names the row actions after the user', () => {
        render(<UsersIndex users={{ data: [{ id: 'u1', name: 'Ada', email: 'a@x.de', login_enabled: true, assets_count: 0 }], meta: { current_page: 1, last_page: 1, per_page: 25, total: 1 } as never }} />);
        expect(screen.getByRole('link', { name: 'View Ada' })).toHaveAttribute('href', '/app/users/u1');
        expect(screen.getByRole('link', { name: 'Edit Ada' })).toHaveAttribute('href', '/app/users/u1/edit');
        expect(screen.getByRole('button', { name: 'Delete Ada' })).toBeInTheDocument();
    });

    it('deletes a user only after the question is confirmed, and toasts a refusal', async () => {
        render(<><ConfirmProvider /><UsersIndex users={{ data: [{ id: 'u1', name: 'Ada', email: 'a@x.de', login_enabled: true, assets_count: 0 }], meta: { current_page: 1, last_page: 1, per_page: 25, total: 1 } as never }} /></>);
        fireEvent.click(screen.getByRole('button', { name: 'Delete Ada' }));
        const dialog = await screen.findByRole('alertdialog', { name: 'Delete Ada?' });
        expect(h.del).not.toHaveBeenCalled();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
        await vi.waitFor(() => expect(h.del).toHaveBeenCalledWith('/app/users/u1', expect.anything()));
        h.del.mock.calls[0][1].onError({ user: 'You cannot delete yourself.' });
        expect(notify.error).toHaveBeenCalledWith('You cannot delete yourself.');
    });

    it('renders a user row with name, email and assets count', () => {
        render(<UsersIndex users={{ data: [{ id: 'u1', name: 'Ada Lovelace', email: 'ada@x.de', login_enabled: true, assets_count: 2 }], meta: { current_page: 1, last_page: 1, per_page: 25, total: 1 } as never }} />);
        expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
        expect(screen.getByText('ada@x.de')).toBeInTheDocument();
        expect(screen.getByText('2')).toBeInTheDocument();
    });

    it('renders a dash for a user with no name', () => {
        render(<UsersIndex users={{ data: [{ id: 'u2', name: null, email: 'bob@x.de', login_enabled: false, assets_count: 0 }], meta: { current_page: 1, last_page: 1, per_page: 25, total: 1 } as never }} />);
        expect(screen.getByText('bob@x.de')).toBeInTheDocument();
        expect(screen.getAllByText('—').length).toBeGreaterThan(0);
    });

    // Ported from the former people/__tests__/index.test.tsx: a user with assets shows the
    // asset count badge on the row (the people-index equivalent of PeopleIndex's assertion).
    it('shows the owned-assets count for a row', () => {
        render(<UsersIndex users={{ data: [{ id: 'p1', name: 'Ada Lovelace', email: 'ada@x.de', login_enabled: true, assets_count: 3 }], meta: { current_page: 1, last_page: 1, per_page: 25, total: 1 } as never }} />);
        expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
        expect(screen.getByText('3')).toBeInTheDocument();
    });

    it('renders the profile columns', () => {
        render(<UsersIndex users={{ data: [{ id: 'u1', name: 'Ada', email: 'a@x.de', login_enabled: true, assets_count: 0, employee_num: 'E-7', jobtitle: 'Engineer', department_name: 'Finance', location_name: 'Berlin' }], meta: { current_page: 1, last_page: 1, per_page: 25, total: 1 } as never }} />);
        for (const t of ['E-7', 'Engineer', 'Finance', 'Berlin']) expect(screen.getByText(t)).toBeInTheDocument();
    });

    const oneRow = () => render(<UsersIndex users={{ data: [{ id: 'u1', name: 'Ada', email: 'a@x.de', login_enabled: false, assets_count: 0 }], meta: { current_page: 1, last_page: 1, per_page: 25, total: 1 } as never }} />);

    it('posts the selected ids to enable login when the user may edit users', () => {
        oneRow();
        fireEvent.click(screen.getAllByRole('checkbox', { name: 'Select row' })[0]);
        fireEvent.click(screen.getByRole('button', { name: /Enable login \(1\)/ }));
        expect(h.post).toHaveBeenCalledWith('/app/users/bulk-enable-login', { ids: ['u1'] }, expect.objectContaining({ preserveScroll: true }));
    });

    it('offers no bulk enable-login without users.edit', () => {
        h.can = { 'users.create': true };
        oneRow();
        expect(screen.queryAllByRole('checkbox', { name: 'Select row' })).toHaveLength(0);
        expect(screen.queryByRole('button', { name: /Enable login/ })).not.toBeInTheDocument();
    });

    it('shows an error toast when the bulk enable-login batch is rejected', () => {
        oneRow();
        fireEvent.click(screen.getAllByRole('checkbox', { name: 'Select row' })[0]);
        fireEvent.click(screen.getByRole('button', { name: /Enable login \(1\)/ }));
        const opts = h.post.mock.calls[0][2];
        opts.onError({ ids: 'Ada Admin cannot be managed.' });
        expect(notify.error).toHaveBeenCalledWith('Ada Admin cannot be managed.');
    });

    it('has no selection column without users.edit', () => {
        h.can = {};
        oneRow();
        expect(screen.queryAllByRole('checkbox', { name: 'Select row' })).toHaveLength(0);
    });

    it('offers Import only with the import and users.create permissions', () => {
        const meta = { current_page: 1, last_page: 1, per_page: 25, total: 0 } as never;
        const cols = [{ name: 'email', required: true, help: '' }];
        h.can = { 'import': true, 'users.create': true };
        const { unmount } = render(<UsersIndex users={{ data: [], meta }} importColumns={cols} />);
        expect(screen.getByRole('button', { name: 'Import' })).toBeInTheDocument();
        unmount();

        h.can = { 'users.create': true };
        render(<UsersIndex users={{ data: [], meta }} importColumns={cols} />);
        expect(screen.queryByRole('button', { name: 'Import' })).not.toBeInTheDocument();
    });
});

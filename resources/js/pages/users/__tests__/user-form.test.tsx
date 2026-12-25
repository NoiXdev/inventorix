import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const submit = vi.fn();
const reset = vi.fn();
const initials: Record<string, unknown>[] = [];
const formState = vi.hoisted(() => ({ processing: false, isDirty: false, errors: {} as Record<string, string> }));
vi.mock('@inertiajs/react', () => ({
    usePage: () => ({ url: '/app/users/create', props: { auth: { user: null, can: {} } } }),
    Link: ({ children, href, className }: any) => <a href={href} className={className}>{children}</a>,
    useForm: (initial: Record<string, unknown>) => {
        initials.push(initial);
        const data: Record<string, unknown> = { ...initial };
        return {
            data,
            setData: (k: string, v: unknown) => { data[k] = v; },
            submit: (...a: unknown[]) => submit(...a),
            reset: () => reset(),
            processing: formState.processing,
            isDirty: formState.isDirty,
            errors: formState.errors,
        };
    },
}));
vi.mock('@/layouts/app-layout', () => ({ default: ({ children }: any) => <div>{children}</div> }));

import { UserForm as BareUserForm } from '../user-form';

const chrome = {
    title: 'Edit user',
    breadcrumbs: [],
    eyebrow: { label: 'Users', href: '/app/users' },
    cancelHref: '/app/users',
};
const UserForm = (props: Omit<React.ComponentProps<typeof BareUserForm>, 'title' | 'breadcrumbs' | 'eyebrow' | 'cancelHref'> & Partial<Pick<React.ComponentProps<typeof BareUserForm>, 'cancelHref'>>) => (
    <BareUserForm {...chrome} {...props} />
);

beforeEach(() => {
    submit.mockClear(); reset.mockClear();
    formState.processing = false; formState.isDirty = false; formState.errors = {};
});

describe('UserForm', () => {
    it('renders firstname, lastname, email and login toggle fields with no person picker', () => {
        render(<UserForm submitUrl="/app/users" method="post" />);
        expect(screen.getByLabelText(/first name/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/last name/i)).toBeInTheDocument();
        expect(screen.getByLabelText('Email')).toBeInTheDocument();
        expect(screen.getByLabelText('Login enabled')).toBeInTheDocument();
        expect(screen.queryByText('Person')).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /select person/i })).not.toBeInTheDocument();
    });

    it('submits firstname, lastname, email and login_enabled on save', () => {
        render(<UserForm
            initial={{ id: 'u1', firstname: 'Ada', lastname: 'Lovelace', email: 'ada@x.de', login_enabled: true }}
            submitUrl="/app/users/u1"
            method="put"
        />);
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(submit).toHaveBeenCalledWith('put', '/app/users/u1');
    });

    it('shows a self-guard description when isSelf is true', () => {
        render(<UserForm
            initial={{ id: 'u1', firstname: 'Ada', lastname: 'Lovelace', email: 'ada@x.de', login_enabled: true }}
            submitUrl="/app/users/u1"
            method="put"
            isSelf
        />);
        expect(screen.getByText('You cannot disable your own login.')).toBeInTheDocument();
    });

    it('shows a generic login description when isSelf is not set', () => {
        render(<UserForm submitUrl="/app/users" method="post" />);
        expect(screen.getByText('Without login, this user is only an asset owner.')).toBeInTheDocument();
    });
});

describe('UserForm language', () => {
    it('renders the language select with the default row naming the default language', () => {
        initials.length = 0;
        render(<UserForm submitUrl="/app/users" method="post" defaultLocale="de" />);
        expect(screen.getByLabelText('Language')).toBeInTheDocument();
        expect(screen.getAllByText('Default (Deutsch)')[0]).toBeInTheDocument();
        expect(initials[0]).toHaveProperty('locale', '');
    });

    it('starts from the user own language', () => {
        initials.length = 0;
        render(<UserForm initial={{ id: 'u1', firstname: 'A', lastname: 'B', email: null, login_enabled: false, locale: 'en' }} submitUrl="/app/users/u1" method="put" />);
        expect(initials[0]).toHaveProperty('locale', 'en');
        expect(screen.getAllByText('English')[0]).toBeInTheDocument();
    });
});

describe('UserForm groups and permissions', () => {
    const catalogue = [
        { section: 'system', label: 'System', permissions: [{ value: 'superuser', label: 'Superuser' }, { value: 'admin', label: 'Admin' }] },
        { section: 'assets', label: 'Assets', permissions: [{ value: 'assets.view', label: 'View' }] },
    ];
    const groupOptions = [{ value: 'g1', label: 'IT-Admin', privileged: false }, { value: 'g2', label: 'Root', privileged: true }];
    const base = {
        initial: { id: 'u1', firstname: 'Ada', lastname: 'L', email: 'a@x.de', login_enabled: true, groups: ['g1'], permissions: { 'assets.view': 1 as const } },
        submitUrl: '/app/users/u1', method: 'put' as const, catalogue, groupOptions,
        effective: { 'assets.view': { granted: true, via: 'IT-Admin' }, superuser: { granted: false, via: null }, admin: { granted: false, via: null } },
    };

    it('shows neither panel nor sends the fields without canAssign', () => {
        initials.length = 0;
        render(<UserForm {...base} canAssign={false} canAssignPrivileged={false} />);
        expect(screen.queryByText('Groups')).not.toBeInTheDocument();
        expect(screen.queryByText('Permissions')).not.toBeInTheDocument();
        expect(initials[0]).not.toHaveProperty('groups');
        expect(initials[0]).not.toHaveProperty('permissions');
    });

    it('shows the groups select and the tristate matrix with effective results when canAssign', () => {
        initials.length = 0;
        render(<UserForm {...base} canAssign canAssignPrivileged={false} />);
        expect(screen.getByText('Groups')).toBeInTheDocument();
        expect(screen.getByLabelText('Member of')).toBeInTheDocument();
        expect(screen.getByText('IT-Admin')).toBeInTheDocument();
        expect(screen.getByText('Permissions')).toBeInTheDocument();
        expect(screen.getByRole('radiogroup', { name: 'Assets View' })).toBeInTheDocument();
        expect(screen.getByText('Granted by IT-Admin')).toBeInTheDocument();
        expect(initials[0]).toMatchObject({ groups: ['g1'], permissions: { 'assets.view': 1 } });
    });

    it('hides the superuser/admin rows and privileged groups unless canAssignPrivileged', () => {
        const { unmount } = render(<UserForm {...base} canAssign canAssignPrivileged={false} />);
        expect(screen.queryByRole('radiogroup', { name: 'System Superuser' })).not.toBeInTheDocument();
        expect(screen.queryByRole('radiogroup', { name: 'System Admin' })).not.toBeInTheDocument();
        fireEvent.click(screen.getByLabelText('Member of'));
        expect(screen.getByRole('option', { name: /IT-Admin/ })).toBeInTheDocument();
        expect(screen.queryByRole('option', { name: /Root/ })).not.toBeInTheDocument();
        unmount();
        render(<UserForm {...base} canAssign canAssignPrivileged />);
        expect(screen.getByRole('radiogroup', { name: 'System Superuser' })).toBeInTheDocument();
        expect(screen.getByRole('radiogroup', { name: 'System Admin' })).toBeInTheDocument();
        fireEvent.click(screen.getByLabelText('Member of'));
        expect(screen.getByRole('option', { name: /Root/ })).toBeInTheDocument();
    });

    it('defaults to empty groups and an empty permissions object on create', () => {
        initials.length = 0;
        render(<UserForm submitUrl="/app/users" method="post" catalogue={catalogue} groupOptions={groupOptions} canAssign canAssignPrivileged />);
        expect(initials[0]).toMatchObject({ groups: [], permissions: {} });
    });

    it('renders the profile fields', () => {
        render(<UserForm submitUrl="/app/users" method="post" departmentOptions={[{ value: 'd1', label: 'Finance' }]} />);
        for (const label of ['Employee number', 'Job title', 'Department', 'Manager', 'Location', 'Phone', 'Mobile', 'Start date', 'End date', 'Notes']) {
            expect(screen.getByLabelText(label)).toBeInTheDocument();
        }
    });
});

describe('UserForm on the form page', () => {
    const catalogue = [{ section: 'assets', label: 'Assets', permissions: [{ value: 'assets.view', label: 'View' }] }];
    const groupOptions = [{ value: 'g1', label: 'IT-Admin', privileged: false }];
    const initial = { id: 'u1', firstname: 'Ada', lastname: 'L', email: 'a@x.de', login_enabled: true };

    it('has one Save and the section headings', () => {
        const { unmount } = render(<UserForm submitUrl="/app/users" method="post" />);
        expect(screen.getAllByRole('button', { name: 'Save' })).toHaveLength(1);
        for (const name of ['General', 'Profile', 'Login access']) {
            expect(screen.getByRole('heading', { name })).toBeInTheDocument();
        }
        expect(screen.queryByRole('heading', { name: 'Groups' })).not.toBeInTheDocument();
        unmount();
        render(<UserForm submitUrl="/app/users" method="post" catalogue={catalogue} groupOptions={groupOptions} canAssign />);
        for (const name of ['Groups', 'Permissions']) {
            expect(screen.getByRole('heading', { name })).toBeInTheDocument();
        }
    });

    it('spans the wide controls', () => {
        render(<UserForm submitUrl="/app/users" method="post" catalogue={catalogue} groupOptions={groupOptions} canAssign />);
        expect(screen.getByLabelText('Notes').closest('.md\\:col-span-2')).not.toBeNull();
        expect(screen.getByLabelText('Member of').closest('.md\\:col-span-2')).not.toBeNull();
        expect(screen.getByRole('radiogroup', { name: 'Assets View' }).closest('.md\\:col-span-2')).not.toBeNull();
    });

    it('shows the create hint as the general section hint', () => {
        render(<UserForm submitUrl="/app/users" method="post" />);
        expect(screen.getByText('If login is enabled, the user receives an email to set their own password.')).toBeInTheDocument();
    });

    it('discards changes', () => {
        formState.isDirty = true;
        render(<UserForm initial={initial} submitUrl="/app/users/u1" method="put" />);
        fireEvent.click(screen.getByRole('button', { name: 'Discard' }));
        expect(reset).toHaveBeenCalledTimes(1);
    });

    it('cancels to the record on edit and to the list on create', () => {
        const { unmount } = render(<UserForm initial={initial} submitUrl="/app/users/u1" method="put" cancelHref="/app/users/u1" />);
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/users/u1');
        unmount();
        render(<UserForm submitUrl="/app/users" method="post" cancelHref="/app/users" />);
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/users');
    });
});

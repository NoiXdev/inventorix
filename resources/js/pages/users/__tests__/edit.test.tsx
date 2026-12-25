import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const router = vi.hoisted(() => ({ post: vi.fn() }));
const page = vi.hoisted(() => ({ url: '/app/users/u1/edit', props: { auth: { user: null, can: {} } } as Record<string, unknown> }));
vi.mock('@inertiajs/react', () => ({
    usePage: () => page,
    Link: ({ children, href, className }: any) => <a href={href} className={className}>{children}</a>,
    useForm: (initial: Record<string, unknown>) => ({ data: initial, setData: vi.fn(), submit: vi.fn(), reset: vi.fn(), processing: false, isDirty: false, errors: {} }),
    router,
}));
vi.mock('@/layouts/app-layout', () => ({ default: ({ breadcrumbs = [], children }: any) => <div><nav aria-label="Breadcrumb">{breadcrumbs.map((b: any) => <span key={b.label}>{b.label}</span>)}</nav>{children}</div> }));

import EditUser from '../edit';
import CreateUser from '../create';

const options = { groupOptions: [], catalogue: [], canAssign: false, canAssignPrivileged: false, departmentOptions: [], locationOptions: [], managerOptions: [] };

describe('User create and edit pages', () => {
    it('edit has one heading and sends a password reset from the head', () => {
        page.url = '/app/users/u1/edit';
        render(<EditUser {...options} isSelf={false} effective={{}}
            user={{ id: 'u1', firstname: 'Ada', lastname: 'L', email: 'a@x.de', login_enabled: true, groups: [], permissions: {} }} />);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        fireEvent.click(screen.getByRole('button', { name: 'Send password reset email' }));
        expect(router.post).toHaveBeenCalledWith('/app/users/u1/send-reset');
    });

    it('edit offers no password reset without an email', () => {
        page.url = '/app/users/u1/edit';
        render(<EditUser {...options} isSelf={false} effective={{}}
            user={{ id: 'u1', firstname: 'Ada', lastname: 'L', email: null, login_enabled: false, groups: [], permissions: {} }} />);
        expect(screen.queryByRole('button', { name: 'Send password reset email' })).not.toBeInTheDocument();
    });

    it('create has one heading and explains the login email', () => {
        page.url = '/app/users/create';
        render(<CreateUser {...options} />);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        // The hint now sits in the general section, not in the page head.
        const hint = screen.getByText('If login is enabled, the user receives an email to set their own password.');
        expect(hint.closest('[data-slot="form-section"]')).toContainElement(screen.getByRole('heading', { name: 'General' }));
    });

    it('the edit eyebrow names the user and links to the record', () => {
        page.url = '/app/users/u1/edit';
        render(<EditUser {...options} isSelf={false} effective={{}}
            user={{ id: 'u1', firstname: 'Ada', lastname: 'Lovelace', email: 'a@x.de', login_enabled: true, groups: [], permissions: {} }} />);
        const link = screen.getAllByRole('link').find((a) => a.textContent?.includes('Ada Lovelace'));
        expect(link).toHaveAttribute('href', '/app/users/u1');
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/users/u1');
    });

    it('the edit breadcrumb names the user the way the eyebrow does', () => {
        page.url = '/app/users/u1/edit';
        const { unmount } = render(<EditUser {...options} isSelf={false} effective={{}}
            user={{ id: 'u1', firstname: 'Ada', lastname: 'Lovelace', email: 'a@x.de', login_enabled: true, groups: [], permissions: {} }} />);
        expect(within(screen.getByRole('navigation', { name: 'Breadcrumb' })).getByText('Ada Lovelace')).toBeInTheDocument();
        unmount();
        render(<EditUser {...options} isSelf={false} effective={{}}
            user={{ id: 'u1', firstname: '', lastname: '', email: 'a@x.de', login_enabled: true, groups: [], permissions: {} }} />);
        expect(within(screen.getByRole('navigation', { name: 'Breadcrumb' })).getByText('a@x.de')).toBeInTheDocument();
    });

    it('the edit eyebrow falls back to the email without a name', () => {
        page.url = '/app/users/u1/edit';
        render(<EditUser {...options} isSelf={false} effective={{}}
            user={{ id: 'u1', firstname: '', lastname: '', email: 'a@x.de', login_enabled: true, groups: [], permissions: {} }} />);
        const link = screen.getAllByRole('link').find((a) => a.textContent?.includes('a@x.de'));
        expect(link).toHaveAttribute('href', '/app/users/u1');
    });
});

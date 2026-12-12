import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const router = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock('@inertiajs/react', () => ({
    useForm: (initial: Record<string, unknown>) => ({ data: initial, setData: vi.fn(), submit: vi.fn(), processing: false, errors: {} }),
    router,
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, description, actions, children }: { title: string; description?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode }) => (
        <div><h1>{title}</h1>{description && <p>{description}</p>}{actions}{children}</div>
    ),
}));

import EditUser from '../edit';
import CreateUser from '../create';

const options = { groupOptions: [], catalogue: [], canAssign: false, canAssignPrivileged: false, departmentOptions: [], locationOptions: [], managerOptions: [] };

describe('User create and edit pages', () => {
    it('edit has one heading and sends a password reset from the header', () => {
        render(<EditUser {...options} isSelf={false} effective={{}}
            user={{ id: 'u1', firstname: 'Ada', lastname: 'L', email: 'a@x.de', login_enabled: true, groups: [], permissions: {} }} />);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        fireEvent.click(screen.getByRole('button', { name: 'Send password reset email' }));
        expect(router.post).toHaveBeenCalledWith('/app/users/u1/send-reset');
    });

    it('edit offers no password reset without an email', () => {
        render(<EditUser {...options} isSelf={false} effective={{}}
            user={{ id: 'u1', firstname: 'Ada', lastname: 'L', email: null, login_enabled: false, groups: [], permissions: {} }} />);
        expect(screen.queryByRole('button', { name: 'Send password reset email' })).not.toBeInTheDocument();
    });

    it('create has one heading and explains the login email', () => {
        render(<CreateUser {...options} />);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByText('If login is enabled, the user receives an email to set their own password.')).toBeInTheDocument();
    });
});

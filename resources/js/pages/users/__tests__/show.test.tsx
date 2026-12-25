import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Like the real layout, the stand-in draws its own heading only while the page keeps the layout's header.
vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, breadcrumbs = [], pageHeader = true, children }: { title: string; breadcrumbs?: { label: string }[]; pageHeader?: boolean; children: React.ReactNode }) => (
        <div><nav aria-label="Breadcrumb">{breadcrumbs.map((b) => <span key={b.label}>{b.label}</span>)}</nav>{pageHeader && <h1>{title}</h1>}{children}</div>
    ),
}));

const page = vi.hoisted(() => ({ url: '/app/users/u1', props: {} as Record<string, unknown> }));
const router = vi.hoisted(() => ({ visit: vi.fn(), delete: vi.fn(), replace: vi.fn() }));
vi.mock('@inertiajs/react', () => ({ usePage: () => page, Link: ({ children, href, ...rest }: any) => <a href={href} {...rest}>{children}</a>, router }));
vi.mock('@/lib/notify', () => ({ notify: { error: vi.fn(), success: vi.fn() } }));

import UserShow from '../show';
import { ConfirmProvider } from '@/hooks/use-confirm';
import { notify } from '@/lib/notify';

const user = { id: 'u1', name: 'Ada Lovelace' as string | null, firstname: 'Ada', lastname: 'Lovelace', email: 'ada@x.de', login_enabled: true, assets_count: 1 };

/** Brix tabs switch on mouse down (Radix), so a test presses and clicks. */
const openTab = (name: string | RegExp) => {
    const tab = screen.getByRole('tab', { name });
    fireEvent.mouseDown(tab);
    fireEvent.click(tab);
};

/** The value (`dd`) of a fact by its label (`dt`). */
const fact = (label: string) => screen.getByText(label, { selector: 'dt' }).nextElementSibling as HTMLElement;

describe('UserShow', () => {
    beforeEach(() => {
        page.props = { auth: { user: null, can: {} } };
        router.delete.mockClear();
    });

    it('lists owned assets', () => {
        render(<UserShow groups={[]} effective={{}} user={user} assets={[{ id: 'a1', name: null, asset_tag: null, model_name: 'X1', serial: 'SN1', status: { id: 's1', name: 'In use', type: 'deployable' }, location_name: 'HQ' }]} />);
        openTab(/^Assets/);
        expect(screen.getByText('X1')).toBeInTheDocument();
    });
    it('shows an empty state', () => {
        render(<UserShow groups={[]} effective={{}} user={{ ...user, assets_count: 0 }} assets={[]} />);
        openTab(/^Assets/);
        expect(screen.getByText(/no assets are assigned/i)).toBeInTheDocument();
    });
    it('shows a login enabled badge', () => {
        render(<UserShow groups={[]} effective={{}} user={user} assets={[]} />);
        expect(screen.getByText('Login enabled')).toBeInTheDocument();
    });
    it('shows a no-login badge when login is disabled', () => {
        render(<UserShow groups={[]} effective={{}} user={{ ...user, login_enabled: false }} assets={[]} />);
        expect(screen.getByText('No login')).toBeInTheDocument();
    });

    it('lists groups and the effective permissions, grouped by section', () => {
        render(<UserShow user={user} assets={[]} groups={['IT-Admin', 'Support']} effective={{ 'assets.view': true, 'assets.edit': false, superuser: false, 'maintenances.view': true }} />);
        openTab('Permissions');
        expect(screen.getByText('IT-Admin')).toBeInTheDocument();
        expect(screen.getByText('Support')).toBeInTheDocument();
        expect(screen.getByText('Effective permissions')).toBeInTheDocument();
        expect(screen.getByText('assets.view')).toBeInTheDocument();
        expect(screen.getByText('maintenances.view')).toBeInTheDocument();
        expect(screen.queryByText('assets.edit')).not.toBeInTheDocument();
        expect(screen.getByRole('tabpanel').querySelector('[data-slot="card"]')).toBeNull();
        expect(screen.getByRole('heading', { level: 2, name: 'Groups' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Effective permissions' })).toBeInTheDocument();
    });

    it('names the user in the last breadcrumb like the heading does', () => {
        const crumb = () => within(screen.getByRole('navigation', { name: 'Breadcrumb' }));
        const { unmount } = render(<UserShow user={user} assets={[]} groups={[]} effective={{}} />);
        expect(crumb().getByText('Ada Lovelace')).toBeInTheDocument();
        unmount();
        render(<UserShow user={{ ...user, name: null }} assets={[]} groups={[]} effective={{}} />);
        expect(crumb().getByText('ada@x.de')).toBeInTheDocument();
    });

    it('shows a hint when the user has no groups or permissions', () => {
        render(<UserShow user={user} assets={[]} groups={[]} effective={{}} />);
        openTab('Permissions');
        expect(screen.getByText(/not in any group/i)).toBeInTheDocument();
        expect(screen.getByText(/no permissions/i)).toBeInTheDocument();
    });

    it('hides Edit and Delete without users.edit / users.delete', () => {
        const { unmount } = render(<UserShow user={user} assets={[]} groups={[]} effective={{}} />);
        expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
        unmount();
        page.props = { auth: { user: null, can: { 'users.edit': true, 'users.delete': true } } };
        render(<UserShow user={user} assets={[]} groups={[]} effective={{}} canManage />);
        expect(screen.getByRole('link', { name: 'Edit' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument();
    });

    it('renders the header Delete button with the destructive variant', () => {
        page.props = { auth: { user: null, can: { 'users.delete': true } } };
        render(<UserShow user={user} assets={[]} groups={[]} effective={{}} canManage />);
        expect(screen.getByRole('button', { name: 'Delete' })).toHaveAttribute('data-variant', 'destructive');
    });

    it('hides Edit and Delete when this user may not be managed (more permissions than the viewer)', () => {
        page.props = { auth: { user: null, can: { 'users.edit': true, 'users.delete': true } } };
        render(<UserShow user={user} assets={[]} groups={[]} effective={{}} canManage={false} />);
        expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
    });

    it('deletes only after the question is confirmed, and toasts a refusal', async () => {
        page.props = { auth: { user: null, can: { 'users.delete': true } } };
        render(<><ConfirmProvider /><UserShow user={user} assets={[]} groups={[]} effective={{}} canManage /></>);
        fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
        const dialog = await screen.findByRole('alertdialog', { name: 'Delete this user?' });
        expect(router.delete).not.toHaveBeenCalled();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
        await vi.waitFor(() => expect(router.delete).toHaveBeenCalledWith('/app/users/u1', { onError: expect.any(Function) }));
        router.delete.mock.calls[0][1].onError({ user: 'This user still has assets.' });
        expect(notify.error).toHaveBeenCalledWith('This user still has assets.');
        router.delete.mock.calls[0][1].onError({});
        expect(notify.error).toHaveBeenLastCalledWith('Could not delete the user.');
    });

    it('shows the profile details with a manager link', () => {
        render(<UserShow user={{ ...user, employee_num: 'E-100', jobtitle: 'Engineer', department_id: 'd1', department_name: 'Finance', manager: { id: 'm1', name: 'Boss Person' }, location_name: 'Berlin', phone: '123', start_date: '2024-01-15' }} assets={[]} groups={[]} effective={{}} />);
        expect(screen.getByText('E-100')).toBeInTheDocument();
        expect(screen.getByText('Engineer')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Finance' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Boss Person' })).toHaveAttribute('href', '/app/users/m1');
        expect(screen.getByText('Berlin')).toBeInTheDocument();
        expect(screen.getByText('2024-01-15')).toBeInTheDocument();
    });

    it('offers the offboarding page only when canOffboard', () => {
        const { unmount } = render(<UserShow user={user} assets={[]} groups={[]} effective={{}} />);
        expect(screen.queryByRole('link', { name: /Offboarding/ })).not.toBeInTheDocument();
        unmount();
        render(<UserShow user={user} assets={[]} groups={[]} effective={{}} canOffboard />);
        expect(screen.getByRole('link', { name: /Offboarding/ })).toHaveAttribute('href', '/app/users/u1/offboard');
    });
});

describe('UserShow detail layout', () => {
    beforeEach(() => { page.props = { auth: { user: null, can: {} } }; });

    const full = {
        ...user, employee_num: 'E-100', jobtitle: 'Engineer', department_id: 'd1', department_name: 'Finance',
        manager: { id: 'm1', name: 'Boss Person' }, location_name: 'Berlin', notes: 'Prefers a big screen.\nWorks Fridays from home.',
    };

    it('opens on the overview, with the main fields grouped', () => {
        render(<UserShow user={{ ...full, phone: '123', start_date: '2024-01-15' }} assets={[]} groups={[]} effective={{}} />);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByRole('heading', { level: 1, name: 'Ada Lovelace' })).toBeInTheDocument();
        expect(document.querySelector('[data-slot="detail-layout"]')).toBeNull();
        expect(screen.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
        expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['General', 'Contact', 'Employment']);
        expect(within(fact('Email')).getByText('ada@x.de')).toBeInTheDocument();
        expect(within(fact('Job title')).getByText('Engineer')).toBeInTheDocument();
        expect(within(fact('Department')).getByRole('link', { name: 'Finance' })).toHaveAttribute('href', '/app/users?filter[department_id]=d1');
        expect(within(fact('Manager')).getByRole('link', { name: 'Boss Person' })).toHaveAttribute('href', '/app/users/m1');
        expect(fact('Phone')).toHaveTextContent('123');
        expect(fact('Mobile')).toHaveTextContent('Not set');
        expect(fact('Start date')).toHaveTextContent('2024-01-15');
        expect(fact('End date')).toHaveTextContent('Not set');
        const notes = within(fact('Notes')).getByText(/Prefers a big screen/);
        expect(notes.textContent).toBe('Prefers a big screen.\nWorks Fridays from home.');
        expect(notes).toHaveClass('whitespace-pre-line');
    });

    it('shows a count only above zero', () => {
        render(<UserShow user={{ ...full, assets_count: 2 }} assets={[]} groups={[]} effective={{}} licenses={[]} accessories={[]} consumables={[{ id: 'k1', consumable_id: 'k', name: 'Toner', qty: 2, checked_out_at: null }]} />);
        expect(screen.getByRole('tablist', { name: 'User sections' })).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: /^Assets.*2/ })).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: 'Licenses' })).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: 'Accessories' })).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: /^Consumables.*2/ })).toBeInTheDocument();
        openTab(/^Consumables/);
        expect(screen.getByRole('link', { name: 'Toner' })).toHaveAttribute('href', '/app/consumables/k');
    });

    it('falls back to a generic title', () => {
        render(<UserShow user={{ ...full, name: null, email: null }} assets={[]} groups={[]} effective={{}} />);
        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('User');
    });

    it('leaves out the tabs the viewer may not see', () => {
        render(<UserShow user={full} assets={[]} groups={[]} effective={{}} />);
        expect(screen.queryByRole('tab', { name: /Licenses/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('tab', { name: /Accessories/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('tab', { name: /Consumables/ })).not.toBeInTheDocument();
    });

    it('links each assigned asset', () => {
        render(<UserShow user={full} assets={[{ id: 'a1', name: 'Laptop', asset_tag: 'INV-1', model_name: 'X1', serial: 'SN1', status: null, location_name: 'HQ' }]} groups={[]} effective={{}} />);
        openTab(/^Assets/);
        expect(screen.getByRole('link', { name: 'Laptop' })).toHaveAttribute('href', '/app/assets/a1');
    });
});

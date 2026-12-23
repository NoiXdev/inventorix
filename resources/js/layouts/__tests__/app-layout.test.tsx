import { render, screen, within } from '@testing-library/react';
import { toast } from '@noix-dev/brix-core';
import { afterEach, describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({ url: '/app', props: {} as Record<string, unknown> }));
vi.mock('@inertiajs/react', () => ({
    usePage: () => page,
    Head: () => null,
    router: { post: vi.fn(), get: vi.fn() },
    Link: ({ children, href, className }: any) => <a href={href} className={className}>{children}</a>,
}));

import AppLayout from '../app-layout';

const setProps = (can: Record<string, boolean>, flash: Record<string, string | null> = {}) => {
    page.props = {
        auth: { user: { id: '1', name: 'Ada Lovelace', email: 'ada@example.com' }, can },
        flash: { success: null, error: null, warning: null, ...flash },
        statusNav: [],
    };
};

afterEach(() => toast.clear());

describe('AppLayout', () => {
    it('renders the title as the page heading and the actions', () => {
        setProps({ 'assets.view': true });
        render(<AppLayout title="Assets" description="Everything we own" actions={<button type="button">New asset</button>}><p>body</p></AppLayout>);
        expect(screen.getByRole('heading', { level: 1, name: 'Assets' })).toBeInTheDocument();
        expect(screen.getByText('Everything we own')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'New asset' })).toBeInTheDocument();
        expect(screen.getByText('body')).toBeInTheDocument();
    });

    it('pageHeader={false} draws no page header', () => {
        setProps({ 'assets.view': true });
        page.props.importResult = { imported: 2, failed: [], warnings: [] };
        render(<AppLayout title="Assets" pageHeader={false}><p>body</p></AppLayout>);
        expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
        expect(screen.queryByText(/^Imported/)).not.toBeInTheDocument();
        expect(screen.getByText('body')).toBeInTheDocument();
        delete page.props.importResult;
    });

    it('shows the flashed import result above the page', () => {
        setProps({ 'assets.view': true });
        page.props.importResult = { imported: 2, failed: [{ row: 4, message: 'Unknown status [x].' }], warnings: [] };
        render(<AppLayout title="Assets"><p>body</p></AppLayout>);
        expect(screen.getByText('Imported 2, 1 failed.')).toBeInTheDocument();
        expect(screen.getByText('Row 4: Unknown status [x].')).toBeInTheDocument();
    });

    it('shows no import result when none was flashed', () => {
        setProps({ 'assets.view': true });
        render(<AppLayout title="Assets"><p>body</p></AppLayout>);
        expect(screen.queryByText(/^Imported/)).not.toBeInTheDocument();
    });

    it('renders badges beside the title', () => {
        setProps({ 'assets.view': true });
        render(<AppLayout title="Laptop" badges={<span>Archived</span>}><p>body</p></AppLayout>);
        expect(screen.getByText('Archived')).toBeInTheDocument();
    });

    it('turns a success flash into a toast', async () => {
        setProps({ 'assets.view': true }, { success: 'Saved.' });
        render(<AppLayout title="Assets"><p>body</p></AppLayout>);
        const status = await screen.findByRole('status');
        expect(within(status).getByText('Saved.')).toBeInTheDocument();
    });

    it('turns a warning flash into an alert toast without the generic line', async () => {
        setProps({ 'assets.view': true }, { warning: 'No recipients configured.' });
        render(<AppLayout title="Settings"><p /></AppLayout>);
        const alert = await screen.findByRole('alert');
        expect(within(alert).getByText('No recipients configured.')).toBeInTheDocument();
        expect(alert).not.toHaveTextContent(/Something went wrong/);
    });

    it('turns an error flash into an alert toast without the generic line', async () => {
        setProps({ 'assets.view': true }, { error: 'Could not save.' });
        render(<AppLayout title="Assets"><p /></AppLayout>);
        const alert = await screen.findByRole('alert');
        expect(within(alert).getByText('Could not save.')).toBeInTheDocument();
        expect(alert).not.toHaveTextContent(/Something went wrong/);
    });

    it('shows every status under Assets with its count, 0 included', () => {
        setProps({ 'assets.view': true });
        page.props.statusNav = [{ id: 's1', name: 'Ready', count: 4 }, { id: 's2', name: 'Broken', count: 0 }];
        render(<AppLayout title="Assets"><p /></AppLayout>);
        expect(screen.getByRole('link', { name: 'Ready 4' })).toHaveAttribute('href', '/app/assets?filter[status_id]=s1');
        expect(screen.getByRole('link', { name: 'Broken 0' })).toHaveAttribute('href', '/app/assets?filter[status_id]=s2');
    });

    it('shows Maintenances only with maintenances.view', () => {
        setProps({ 'assets.view': true });
        const { unmount } = render(<AppLayout title="Assets"><p /></AppLayout>);
        expect(screen.queryByRole('link', { name: /Maintenances/ })).not.toBeInTheDocument();
        unmount();
        setProps({ 'maintenances.view': true });
        render(<AppLayout title="Assets"><p /></AppLayout>);
        expect(screen.getByRole('link', { name: /Maintenances/ })).toHaveAttribute('href', '/app/maintenances');
    });

    it('hides Dashboard for a user without any permission', () => {
        setProps({});
        render(<AppLayout title="My items"><p /></AppLayout>);
        expect(screen.queryByRole('link', { name: /Dashboard/ })).not.toBeInTheDocument();
        expect(screen.getByRole('link', { name: /My items/ })).toBeInTheDocument();
    });
});

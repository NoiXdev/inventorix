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

    it('turns a success flash into a toast', async () => {
        setProps({ 'assets.view': true }, { success: 'Saved.' });
        render(<AppLayout title="Assets"><p>body</p></AppLayout>);
        const status = await screen.findByRole('status');
        expect(within(status).getByText('Saved.')).toBeInTheDocument();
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

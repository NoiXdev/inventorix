import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({ url: '/app', props: {} as Record<string, unknown> }));
vi.mock('@inertiajs/react', () => ({
    usePage: () => page,
    Link: ({ children, href, className }: any) => <a href={href} className={className}>{children}</a>,
}));

import { AppSidebar } from '../app-sidebar';

const setCan = (can: Record<string, boolean>) => { page.props = { auth: { user: null, can }, statusNav: [] }; };

const KEY = 'inventorix.nav.closedGroups';

describe('AppSidebar', () => {
    beforeEach(() => { localStorage.clear(); page.url = '/app'; });

    it('hides entries the user may not use', () => {
        setCan({ 'assets.view': true });
        render(<AppSidebar />);
        expect(screen.getByRole('link', { name: /Assets/ })).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: /Users/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('link', { name: /Settings/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('link', { name: /Groups/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('link', { name: /Handovers/ })).not.toBeInTheDocument();
        expect(screen.getByRole('link', { name: /Dashboard/ })).toBeInTheDocument();
    });

    it('shows Users and Settings with users.view and superuser', () => {
        setCan({ 'users.view': true, superuser: true });
        render(<AppSidebar />);
        expect(screen.getByRole('link', { name: /Users/ })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /Settings/ })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /Groups/ })).toHaveAttribute('href', '/app/groups');
    });

    it('shows Groups to superusers only, not to admins', () => {
        setCan({ admin: true, 'users.view': true });
        render(<AppSidebar />);
        expect(screen.getByRole('link', { name: /Users/ })).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: /Groups/ })).not.toBeInTheDocument();
    });

    it('drops a group heading when all of its items are hidden', () => {
        setCan({ 'assets.view': true });
        render(<AppSidebar />);
        expect(screen.getByText('Inventory')).toBeInTheDocument();
        expect(screen.queryByText('Administration')).not.toBeInTheDocument();
        expect(screen.queryByText('Reports')).not.toBeInTheDocument();
        expect(screen.queryByText('Tools')).not.toBeInTheDocument();
    });

    it('gates the QR generator on assets.create', () => {
        setCan({ 'assets.view': true });
        const { unmount } = render(<AppSidebar />);
        expect(screen.queryByRole('link', { name: /QR Generator/ })).not.toBeInTheDocument();
        unmount();
        setCan({ 'assets.create': true });
        render(<AppSidebar />);
        expect(screen.getByRole('link', { name: /QR Generator/ })).toBeInTheDocument();
    });

    it('shows Audit only with assets.view and assets.audit', () => {
        setCan({ 'assets.audit': true });
        const { unmount } = render(<AppSidebar />);
        expect(screen.queryByRole('link', { name: /^Audit$/ })).not.toBeInTheDocument();
        unmount();
        setCan({ 'assets.audit': true, 'assets.view': true });
        render(<AppSidebar />);
        expect(screen.getByRole('link', { name: /^Audit$/ })).toHaveAttribute('href', '/app/assets/audit');
    });

    it('hides Dashboard for a user without any permission but keeps My items', () => {
        setCan({});
        render(<AppSidebar />);
        expect(screen.queryByRole('link', { name: /Dashboard/ })).not.toBeInTheDocument();
        expect(screen.getByRole('link', { name: /My items/ })).toBeInTheDocument();
    });
    it('moves Manufacturers into the Master data group', () => {
        setCan({ 'assets.view': true, 'manufacturers.view': true });
        render(<AppSidebar />);
        const trigger = screen.getByRole('button', { name: /Master data/ });
        const group = trigger.closest('[data-slot="nav-group"]') as HTMLElement;
        expect(group).toContainElement(screen.getByRole('link', { name: /Manufacturers/ }));
        const inventory = screen.getByRole('button', { name: /Inventory/ }).closest('[data-slot="nav-group"]') as HTMLElement;
        expect(inventory).not.toContainElement(screen.getByRole('link', { name: /Manufacturers/ }));
    });

    it('folds a group and remembers it', () => {
        setCan({ 'users.view': true });
        render(<AppSidebar />);
        expect(screen.getByRole('link', { name: /Users/ })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: /Administration/ }));
        expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual(['administration']);
        expect(screen.queryByRole('link', { name: /Users/ })).not.toBeInTheDocument();
    });

    it('opens the folded group that holds the current page', () => {
        setCan({ 'assets.view': true });
        localStorage.setItem(KEY, JSON.stringify(['inventory']));
        page.url = '/app/assets';
        render(<AppSidebar />);
        expect(screen.getByRole('link', { name: /Assets/ })).toBeInTheDocument();
        // Stored state is untouched until the user presses a trigger.
        expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual(['inventory']);
    });

    it('lets the user fold the group that holds the current page', () => {
        setCan({ 'assets.view': true });
        localStorage.setItem(KEY, JSON.stringify(['inventory']));
        page.url = '/app/assets';
        render(<AppSidebar />);
        fireEvent.click(screen.getByRole('button', { name: /Inventory/ }));
        expect(screen.queryByRole('link', { name: /^Assets$/ })).not.toBeInTheDocument();
        expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual(['inventory']);
        fireEvent.click(screen.getByRole('button', { name: /Inventory/ }));
        expect(screen.getByRole('link', { name: /^Assets$/ })).toBeInTheDocument();
        expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual([]);
    });

    it('keeps a folded group without the current page folded', () => {
        setCan({ 'assets.view': true, 'users.view': true });
        localStorage.setItem(KEY, JSON.stringify(['administration']));
        page.url = '/app/assets';
        render(<AppSidebar />);
        expect(screen.queryByRole('link', { name: /Users/ })).not.toBeInTheDocument();
    });

    it('treats unreadable storage as no folded groups', () => {
        setCan({ 'users.view': true });
        localStorage.setItem(KEY, '{not json');
        render(<AppSidebar />);
        expect(screen.getByRole('link', { name: /Users/ })).toBeInTheDocument();
    });

    it('draws a status dot per type', () => {
        setCan({ 'assets.view': true });
        page.props.statusNav = [
            { id: 's1', name: 'Ready', count: 1, type: 'deployable' },
            { id: 's2', name: 'Pending', count: 0, type: 'pending' },
            { id: 's3', name: 'Broken', count: 0, type: 'undeployable' },
            { id: 's4', name: 'Gone', count: 0, type: 'archived' },
        ];
        render(<AppSidebar />);
        const dot = (name: string) => screen.getByRole('link', { name: new RegExp(name) }).querySelector('[data-slot="status-dot"]');
        expect(dot('Ready')).toHaveClass('bg-success');
        expect(dot('Pending')).toHaveClass('bg-warning');
        expect(dot('Broken')).toHaveClass('bg-destructive');
        expect(dot('Gone')).toHaveClass('bg-muted-foreground');
    });
});

import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@inertiajs/react', () => ({
    Head: () => null,
    usePage: () => ({ url: '/app/my-items', props: {} }),
    Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a>,
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, pageHeader = true, children }: { title: string; pageHeader?: boolean; children: React.ReactNode }) => (
        <div>{pageHeader && <h1>{title}</h1>}{children}</div>
    ),
}));

import MyItems from '../index';

const none = { assets: [], licenses: [], accessories: [], consumables: [], pendingAcceptances: [] };

describe('My items page', () => {
    it('shows the empty state', () => {
        render(<MyItems {...none} />);
        expect(screen.getByText('You have no items checked out.')).toBeInTheDocument();
    });

    it('links a pending acceptance to its review page', () => {
        render(<MyItems {...none} pendingAcceptances={[{ id: 'abc', item_name: 'Headset', sent_at: '2026-11-01' }]} />);
        const pending = screen.getByRole('region', { name: 'Pending acceptances' });
        expect(within(pending).getByText('Headset')).toBeInTheDocument();
        expect(within(pending).getByRole('link', { name: 'Review' })).toHaveAttribute('href', '/app/my-items/acceptances/abc');
    });

    it('lists assets in their own section with the acceptance state', () => {
        render(<MyItems {...none} assets={[{ id: '1', name: 'ThinkPad', asset_tag: 'A-1', model: 'T14', serial: 'S1', checked_out_at: '01.11.2026', acceptance: 'declined', href: '/app/assets/1' }]} />);
        const section = screen.getByRole('region', { name: 'Assets' });
        expect(within(section).getByRole('link', { name: 'ThinkPad' })).toHaveAttribute('href', '/app/assets/1');
        expect(within(section).getByRole('row', { name: /ThinkPad/ })).toHaveTextContent('Declined');
        expect(screen.getAllByRole('heading', { name: 'My items' })).toHaveLength(1);
    });

    it('lists licenses, accessories and consumables with their quantities', () => {
        render(<MyItems {...none}
            licenses={[{ name: 'Office', checked_out_at: null, href: null }]}
            accessories={[{ name: 'Mouse', qty: 2, checked_out_at: null, href: null }]}
            consumables={[{ name: 'Toner', qty: 3, checked_out_at: null, href: null }]} />);
        expect(within(screen.getByRole('region', { name: 'Licenses' })).getByText('Office')).toBeInTheDocument();
        expect(within(screen.getByRole('region', { name: 'Accessories' })).getByRole('row', { name: /Mouse/ })).toHaveTextContent('2');
        expect(within(screen.getByRole('region', { name: 'Consumables' })).getByRole('row', { name: /Toner/ })).toHaveTextContent('3');
    });

    it('renders an asset without a link when href is null', () => {
        render(<MyItems {...none} assets={[{ id: '1', name: 'ThinkPad', asset_tag: 'A-1', model: null, serial: null, checked_out_at: null, acceptance: null, href: null }]} />);
        expect(screen.getByText('ThinkPad')).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'ThinkPad' })).not.toBeInTheDocument();
    });

    it('draws each section as a titled block in the page card', () => {
        const { container } = render(<MyItems {...none}
            assets={[{ id: '1', name: 'ThinkPad', asset_tag: 'A-1', model: null, serial: null, checked_out_at: null, acceptance: null, href: null }]}
            licenses={[{ name: 'Office', checked_out_at: null, href: null }]} />);
        const card = container.querySelector('[data-slot="page-card"]') as HTMLElement;
        expect(card).not.toBeNull();
        expect(within(card).getByRole('heading', { level: 2, name: 'Assets' })).toBeInTheDocument();
        expect(within(card).getByRole('heading', { level: 2, name: 'Licenses' })).toBeInTheDocument();
        expect(container.querySelector('[data-slot="card"]')).toBeNull();
    });
});

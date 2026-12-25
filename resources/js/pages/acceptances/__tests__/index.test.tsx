import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const router = vi.hoisted(() => ({ post: vi.fn(), get: vi.fn(), visit: vi.fn(), reload: vi.fn() }));
vi.mock('@inertiajs/react', () => ({
    Link: ({ href, children, ...rest }: any) => <a href={href} {...rest}>{children}</a>,
    usePage: () => ({ url: '/app/acceptances', props: {} }),
    router,
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, pageHeader = true, children }: { title: string; pageHeader?: boolean; children: React.ReactNode }) => (
        <div>{pageHeader && <h1>{title}</h1>}{children}</div>
    ),
}));

import AcceptancesIndex from '../index';

const meta = { current_page: 1, last_page: 1, per_page: 25, total: 1, from: 1, to: 1 } as never;
const row = {
    id: 'x1', item_type: 'asset', item_name: 'ThinkPad', item_url: '/app/assets/1', user_name: 'Ada', user_url: '/app/users/1',
    can_remind: true, link: 'https://example.test/acceptance/x1', status: 'pending' as const, sent_at: '01.11.2026', answered_at: null, note: null,
};

const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 20)));
/** Opens a menu the way a pointer does. */
const openMenu = async (trigger: HTMLElement) => {
    fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false, pointerType: 'mouse' });
    fireEvent.click(trigger);
    await settle();
};

describe('Acceptances index', () => {
    it('has one heading, and the description inside the card', () => {
        render(<AcceptancesIndex acceptances={{ data: [row], meta }} status="pending" />);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByRole('heading', { level: 1, name: 'Acceptances' })).toBeInTheDocument();
        expect(screen.getByText(/Users answer through the link in their email/)).toHaveClass('text-muted-foreground');
    });

    it('puts the item first, in bold, with the type under it', () => {
        render(<AcceptancesIndex acceptances={{ data: [row], meta }} status="pending" />);
        expect(screen.getAllByRole('columnheader')[0]).toHaveTextContent('Item');
        const link = screen.getByRole('link', { name: 'ThinkPad' });
        expect(link.parentElement).toHaveClass('font-semibold');
    });

    it('copies the link and sends a reminder from the menu', async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
        render(<AcceptancesIndex acceptances={{ data: [row], meta }} status="pending" />);
        expect(screen.getAllByText('Pending').length).toBeGreaterThan(0);
        await openMenu(screen.getByRole('button', { name: 'Actions for Ada' }));
        fireEvent.click(screen.getByRole('menuitem', { name: 'Copy link' }));
        expect(writeText).toHaveBeenCalledWith('https://example.test/acceptance/x1');
        await openMenu(screen.getByRole('button', { name: 'Actions for Ada' }));
        fireEvent.click(screen.getByRole('menuitem', { name: 'Send again' }));
        expect(router.post).toHaveBeenCalledWith('/app/acceptances/x1/remind', {}, expect.anything());
    });

    it('has no menu for an answered acceptance', () => {
        render(<AcceptancesIndex acceptances={{ data: [{ ...row, status: 'accepted', link: null, can_remind: false }], meta }} status="all" />);
        expect(screen.queryByRole('button', { name: 'Actions for Ada' })).not.toBeInTheDocument();
    });
});

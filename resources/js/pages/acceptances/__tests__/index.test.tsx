import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const router = vi.hoisted(() => ({ post: vi.fn(), get: vi.fn(), visit: vi.fn(), reload: vi.fn() }));
vi.mock('@inertiajs/react', () => ({
    Link: ({ href, children, ...rest }: any) => <a href={href} {...rest}>{children}</a>,
    usePage: () => ({ url: '/app/acceptances', props: {} }),
    router,
}));
// The page's heading and description move into the layout, so the stand-in draws them.
vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, description, children }: { title: string; description?: React.ReactNode; children: React.ReactNode }) => (
        <div><h1>{title}</h1><p>{description}</p>{children}</div>
    ),
}));

import AcceptancesIndex from '../index';

const meta = { current_page: 1, last_page: 1, per_page: 25, total: 1, from: 1, to: 1 } as never;
const row = {
    id: 'x1', item_type: 'asset', item_name: 'ThinkPad', item_url: '/app/assets/1', user_name: 'Ada', user_url: '/app/users/1',
    can_remind: true, link: 'https://example.test/acceptance/x1', status: 'pending' as const, sent_at: '01.11.2026', answered_at: null, note: null,
};

describe('Acceptances index', () => {
    it('has one heading with the description from the layout', () => {
        render(<AcceptancesIndex acceptances={{ data: [row], meta }} status="pending" />);
        expect(screen.getAllByRole('heading', { name: 'Acceptances' })).toHaveLength(1);
        expect(screen.getByText(/Users answer through the link in their email/)).toBeInTheDocument();
    });

    it('shows the status and sends a reminder', () => {
        render(<AcceptancesIndex acceptances={{ data: [row], meta }} status="pending" />);
        expect(screen.getAllByText('Pending').length).toBeGreaterThan(0);
        fireEvent.click(screen.getByRole('button', { name: 'Send again to Ada' }));
        expect(router.post).toHaveBeenCalledWith('/app/acceptances/x1/remind', {}, expect.anything());
        expect(screen.getByRole('button', { name: 'Copy link for Ada' })).toBeInTheDocument();
    });
});

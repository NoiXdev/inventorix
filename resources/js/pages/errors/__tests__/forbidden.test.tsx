import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@inertiajs/react', () => ({
    usePage: () => ({ url: '/app/settings', props: {} }),
    Link: ({ href, children, ...rest }: any) => <a href={href} {...rest}>{children}</a>,
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

import Forbidden from '../forbidden';

describe('Forbidden page', () => {
    it('explains the missing permission and links back', () => {
        const { container } = render(<Forbidden />);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        const card = container.querySelector('[data-slot="page-card"]') as HTMLElement;
        expect(within(card).getByRole('heading', { level: 2, name: "You don't have access to this page" })).toBeInTheDocument();
        expect(screen.getByText(/Ask an administrator/)).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Back to the dashboard' })).toHaveAttribute('href', '/app');
    });

    it('does not borrow the refused page\'s nav icon or group label', () => {
        const { container } = render(<Forbidden />);
        expect(container.querySelector('[data-slot="icon-tile"]')).toBeNull();
        expect(screen.queryByText('Settings')).not.toBeInTheDocument();
    });
});

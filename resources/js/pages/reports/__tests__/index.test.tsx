import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, pageHeader = true, children }: { title: string; pageHeader?: boolean; children: React.ReactNode }) => (
        <div>{pageHeader && <h1>{title}</h1>}{children}</div>
    ),
}));
vi.mock('@inertiajs/react', () => ({
    usePage: () => ({ url: '/app/reports', props: {} }),
    Link: ({ children, href, ...rest }: any) => <a href={href} {...rest}>{children}</a>,
}));

import ReportsIndex from '../index';

describe('ReportsIndex', () => {
    it('renders a tile per report linking to it', () => {
        render(<ReportsIndex reports={[
            { key: 'state_overview', label: 'Status-Übersicht', description: 'desc', icon: 'PieChart' },
        ]} />);
        const link = screen.getByRole('link', { name: /Status-Übersicht/ });
        expect(link).toHaveAttribute('href', '/app/reports/state_overview');
        expect(link).toHaveTextContent('desc');
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    });

    it('has one heading, with the nav icon', () => {
        const { container } = render(<ReportsIndex reports={[
            { key: 'state_overview', label: 'Status-Übersicht', description: 'desc', icon: 'PieChart' },
        ]} />);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(container.querySelectorAll('[data-slot="page-card"]')).toHaveLength(1);
        expect(container.querySelector('[data-slot="icon-tile"]')).not.toBeNull();
    });
});

import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({ url: '/app/maintenances', props: {} as Record<string, unknown> }));
vi.mock('@inertiajs/react', () => ({
    usePage: () => page,
    Link: ({ children, href, className }: any) => <a href={href} className={className}>{children}</a>,
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ children }: any) => <div data-testid="layout">{children}</div>,
}));

import { PlainPage } from '../plain-page';

describe('PlainPage', () => {
    it('draws one h1, the nav group eyebrow, the actions and the children in one card', () => {
        const { container } = render(
            <PlainPage title="Maintenance" breadcrumbs={[]} actions={<button>Act</button>}><p>body</p></PlainPage>,
        );
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByText('Inventory')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Act' })).toBeInTheDocument();
        expect(container.querySelectorAll('[data-slot="page-card"]')).toHaveLength(1);
        expect(container.querySelector('[data-slot="icon-tile"]')).not.toBeNull();
        expect(screen.getByText('body')).toBeInTheDocument();
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    });

    it('drops the icon tile and the nav eyebrow with nav={false}', () => {
        const { container } = render(<PlainPage title="Maintenance" breadcrumbs={[]} nav={false}><p>body</p></PlainPage>);
        expect(container.querySelector('[data-slot="icon-tile"]')).toBeNull();
        expect(screen.queryByText('Inventory')).toBeNull();
        expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    });

    it('takes an eyebrow override', () => {
        render(<PlainPage title="Report" breadcrumbs={[]} eyebrow={{ label: 'Reports', href: '/app/reports' }}><p>body</p></PlainPage>);
        expect(screen.getByRole('link', { name: 'Reports' })).toHaveAttribute('href', '/app/reports');
        expect(screen.queryByText('Inventory')).toBeNull();
    });
});

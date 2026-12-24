import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({ url: '/app/assets?page=2', props: {} as Record<string, unknown> }));
vi.mock('@inertiajs/react', () => ({
    usePage: () => page,
    Link: ({ children, href, className }: any) => <a href={href} className={className}>{children}</a>,
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ children, pageHeader }: any) => <div data-testid="layout" data-page-header={String(pageHeader)}>{children}</div>,
}));

import { ListPage } from '../list-page';

describe('ListPage', () => {
    it('draws the nav icon tile, the group as eyebrow and the count', () => {
        page.props = {};
        const { container } = render(
            <ListPage title="Assets" breadcrumbs={[]} count={312}><p>table</p></ListPage>,
        );
        expect(screen.getByText('Inventory')).toBeInTheDocument();
        expect(screen.getByText('312')).toBeInTheDocument();
        expect(container.querySelector('[data-slot="icon-tile"]')).not.toBeNull();
        expect(screen.getByRole('heading', { level: 1, name: 'Assets' })).toBeInTheDocument();
        expect(screen.getByTestId('layout')).toHaveAttribute('data-page-header', 'false');
    });

    it('draws the notice under the head, before the children', () => {
        page.props = {};
        render(<ListPage title="Assets" breadcrumbs={[]} notice={<p>careful</p>}><p>table</p></ListPage>);
        const notice = screen.getByText('careful');
        const head = document.querySelector('[data-slot="page-head-root"]') as HTMLElement;
        expect(notice.closest('[data-slot="list-notice"]')).toHaveClass('px-4', 'pb-3');
        expect(head.compareDocumentPosition(notice) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(notice.compareDocumentPosition(screen.getByText('table')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('renders the import result inside the card', () => {
        page.props = { importResult: { imported: 3, failed: [], warnings: [] } };
        const { container } = render(<ListPage title="Assets" breadcrumbs={[]}><p>table</p></ListPage>);
        const card = container.querySelector('[data-slot="page-card"]') as HTMLElement;
        expect(within(card).getByRole('status')).toBeInTheDocument();
        expect(within(card).getByText('table')).toBeInTheDocument();
    });

    it('draws no tile or eyebrow for a path outside the nav', () => {
        page.url = '/app/unknown-place';
        page.props = {};
        const { container } = render(<ListPage title="Odd" breadcrumbs={[]}><p>x</p></ListPage>);
        expect(container.querySelector('[data-slot="icon-tile"]')).toBeNull();
        expect(screen.getByRole('heading', { name: 'Odd' })).toBeInTheDocument();
        page.url = '/app/assets?page=2';
    });
});

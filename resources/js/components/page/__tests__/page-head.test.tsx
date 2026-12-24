import { render, screen } from '@testing-library/react';
import { Package } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@inertiajs/react', () => ({
    usePage: () => ({ url: '/app', props: {} }),
    Link: ({ children, href, className }: any) => <a href={href} className={className}>{children}</a>,
}));

import { navEntryFor } from '@/config/nav';
import { IconTile, PageHead } from '../page-head';

describe('PageHead', () => {
    it("renders the title as the page's h1", () => {
        render(<PageHead title="Assets" leading={<IconTile icon={Package} />} />);
        expect(screen.getByRole('heading', { level: 1, name: 'Assets' })).toBeInTheDocument();
    });

    it('renders an eyebrow with an href as a link', () => {
        render(<PageHead title="Laptop" eyebrow={{ label: 'Assets · INV-7', href: '/app/assets' }} />);
        expect(screen.getByRole('link', { name: 'Assets · INV-7' })).toHaveAttribute('href', '/app/assets');
    });

    it('draws a linked eyebrow in the primary colour, not uppercased, with an up arrow', () => {
        render(<PageHead title="Laptop" eyebrow={{ label: 'Assets · INV-7', href: '/app/assets' }} />);
        const link = screen.getByRole('link', { name: 'Assets · INV-7' });
        expect(link).toHaveClass('text-primary', 'focus-visible:ring-2');
        expect(link).not.toHaveClass('uppercase');
        expect(link.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    });

    it('draws a plain eyebrow in the primary colour without an arrow', () => {
        render(<PageHead title="Laptop" eyebrow={{ label: 'Assets' }} />);
        const text = screen.getByText('Assets');
        expect(text).toHaveClass('text-primary');
        expect(text).not.toHaveClass('uppercase');
        expect(text.querySelector('svg')).toBeNull();
    });

    it('renders an eyebrow without an href as plain text', () => {
        render(<PageHead title="Laptop" eyebrow={{ label: 'Assets' }} />);
        expect(screen.getByText('Assets')).toBeInTheDocument();
        expect(screen.queryByRole('link')).not.toBeInTheDocument();
    });

    it('formats the count and hides it when null', () => {
        const { rerender } = render(<PageHead title="Assets" count={1284} />);
        expect(screen.getByText('1,284')).toBeInTheDocument();
        rerender(<PageHead title="Assets" count={null} />);
        expect(screen.queryByText('1,284')).not.toBeInTheDocument();
        expect(document.querySelector('[data-slot="page-head-count"]')).toBeNull();
    });

    it('hides the visible count from screen readers and speaks it in words', () => {
        render(<PageHead title="Assets" count={3} />);
        expect(document.querySelector('[data-slot="page-head-count"]')).toHaveAttribute('aria-hidden', 'true');
        expect(screen.getByText('3 entries')).toHaveClass('sr-only');
    });

    it('speaks a single entry in the singular', () => {
        render(<PageHead title="Maintenances" count={1} />);
        expect(screen.getByText('1 entry')).toHaveClass('sr-only');
    });

    it('navEntryFor finds the asset entry for a nested path', () => {
        const hit = navEntryFor('/app/assets/a1/edit');
        expect(hit?.item.href).toBe('/app/assets');
        expect(hit?.group.id).toBe('inventory');
        expect(navEntryFor('/nowhere')).toBeNull();
    });
});

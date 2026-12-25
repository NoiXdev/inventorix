import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@inertiajs/react', () => ({
    Head: () => null,
    usePage: () => ({ url: '/app/my-items/acceptances/1', props: {} }),
    Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a>,
    useForm: (initial: Record<string, unknown>) => ({ data: initial, setData: vi.fn(), transform: vi.fn(), post: vi.fn(), processing: false, errors: {} }),
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, pageHeader = true, children }: { title: string; pageHeader?: boolean; children: React.ReactNode }) => (
        <div>{pageHeader && <h1>{title}</h1>}{children}</div>
    ),
}));
vi.mock('@/components/handover/signature-pad', () => ({ SignaturePad: () => <div data-testid="signature" /> }));

import MyAcceptance from '../acceptance';

const acceptance = { item_name: 'ThinkPad 7', user_name: 'Ada', eula_text: null, status: 'pending' as const, answered_at: null };

describe('My acceptance page', () => {
    it('shows the item, the buttons and a link back through the eyebrow', () => {
        render(<MyAcceptance acceptance={acceptance} submitUrl="/app/my-items/acceptances/1" />);
        expect(screen.getByRole('heading', { level: 2, name: 'ThinkPad 7' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'I accept the item' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'My items' })).toHaveAttribute('href', '/app/my-items');
    });

    it('has one h1 and sits in one page card without a Brix card', () => {
        const { container } = render(<MyAcceptance acceptance={acceptance} submitUrl="/x" />);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(container.querySelectorAll('[data-slot="page-card"]')).toHaveLength(1);
        expect(container.querySelector('[data-slot="card"]')).toBeNull();
    });

    it('hides the buttons once answered', () => {
        render(<MyAcceptance acceptance={{ ...acceptance, status: 'accepted', answered_at: '01.11.2026 10:00' }} submitUrl="/x" />);
        expect(screen.queryByRole('button', { name: /accept the item/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Decline' })).not.toBeInTheDocument();
    });
});

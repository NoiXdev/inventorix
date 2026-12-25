import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({ url: '/app/handovers', props: {} as Record<string, unknown> }));
vi.mock('@inertiajs/react', () => ({
    usePage: () => page,
    Link: ({ href, children, ...rest }: any) => <a href={href} {...rest}>{children}</a>,
    router: { reload: vi.fn(), get: vi.fn(), visit: vi.fn(), delete: vi.fn() },
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, actions, pageHeader = true, children }: { title: string; actions?: React.ReactNode; pageHeader?: boolean; children: React.ReactNode }) => (
        <div>{pageHeader && <><h1>{title}</h1>{actions}</>}{children}</div>
    ),
}));

import Handovers from '../index';

const meta = { current_page: 1, last_page: 1, per_page: 25, total: 1 } as never;
const row = {
    id: 'h1', type: 'issue', type_label: 'Issue', recipient_name: 'Max Mustermann', recipient_kind_label: 'Internal',
    assets_count: 1, created_by_name: null, signed_at: null, pdf_ready: true, pdf_url: 'https://example.test/app/handovers/h1/pdf?signature=abc',
};

const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 20)));
/** Opens a menu the way a pointer does. */
const openMenu = async (trigger: HTMLElement) => {
    fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false, pointerType: 'mouse' });
    fireEvent.click(trigger);
    await settle();
};

describe('handovers index', () => {
    beforeEach(() => { page.props = { auth: { user: null, can: {} } }; });

    it('hides New handover without handovers.create', () => {
        render(<Handovers handovers={{ data: [], meta } as never} />);
        expect(screen.queryByRole('link', { name: 'New handover' })).not.toBeInTheDocument();
    });

    it('shows New handover with handovers.create', () => {
        page.props = { auth: { user: null, can: { 'handovers.create': true } } };
        render(<Handovers handovers={{ data: [], meta } as never} />);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByRole('link', { name: 'New handover' })).toHaveAttribute('href', '/app/handovers/create');
    });

    it('puts the recipient first, in bold, with the kind under it', () => {
        render(<Handovers handovers={{ data: [row], meta } as never} />);
        const headers = screen.getAllByRole('columnheader').map((h) => h.textContent?.trim());
        expect(headers[0]).toMatch(/Recipient/);
        const name = screen.getByText('Max Mustermann');
        expect(name).toHaveClass('font-semibold');
        expect(name.nextElementSibling).toHaveTextContent('Internal');
    });

    it('offers the PDF only when it is ready', async () => {
        const { unmount } = render(<Handovers handovers={{ data: [row], meta } as never} />);
        await openMenu(screen.getByRole('button', { name: 'Actions for Max Mustermann' }));
        const item = screen.getByRole('menuitem', { name: 'Download PDF' });
        expect(item).toHaveAttribute('href', row.pdf_url);
        expect(item).toHaveAttribute('download');
        expect(screen.getAllByRole('menuitem')).toHaveLength(1);
        unmount();
        render(<Handovers handovers={{ data: [{ ...row, pdf_ready: false }], meta } as never} />);
        expect(screen.queryByRole('button', { name: 'Actions for Max Mustermann' })).not.toBeInTheDocument();
    });
});

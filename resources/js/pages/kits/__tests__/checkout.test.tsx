import { useRef, useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const post = vi.fn();
vi.mock('@inertiajs/react', () => ({
    useForm: <T extends Record<string, unknown>>(initial: T) => {
        const [data, setAll] = useState(initial);
        const transform = useRef<(d: T) => unknown>((d) => d);
        return {
            data,
            setData: (k: string, v: unknown) => setAll((d) => ({ ...d, [k]: v })),
            transform: (fn: (d: T) => unknown) => { transform.current = fn; },
            post: (url: string) => post(url, transform.current(data)),
            processing: false,
            isDirty: false,
            errors: {},
        };
    },
    Link: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
    usePage: () => ({ url: '/app/kits/k1/checkout', props: {} }),
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

import KitCheckout from '../checkout';

const props = {
    kit: { id: 'k1', name: 'New hire' },
    lines: [
        {
            id: 'l1', type: 'model' as const, name: 'ThinkPad', qty: 2, available: true, stock: 3,
            candidates: [
                { value: 'a1', label: 'INV-1' },
                { value: 'a2', label: 'INV-2' },
                { value: 'a3', label: 'INV-3' },
            ],
            preselected: ['a1', 'a2'],
        },
        { id: 'l2', type: 'license' as const, name: 'Office', qty: 1, available: true, stock: 4 },
        { id: 'l3', type: 'consumable' as const, name: 'Toner', qty: 3, available: true, stock: 10 },
    ],
    blocked: [] as string[],
    userOptions: [{ value: 'u1', label: 'Nina New' }],
    userCreateUrl: '/app/users/quick',
};

const assetSelect = (n: number) => screen.getByLabelText(`ThinkPad ${n}`);

describe('Kit check-out page', () => {
    beforeEach(() => post.mockClear());

    it('spans the user and note fields over both columns', () => {
        render(<KitCheckout {...props} />);
        expect(screen.getByText('User', { selector: 'label' }).closest('.md\\:col-span-2')).not.toBeNull();
        expect(screen.getByLabelText(/^Note/).closest('.md\\:col-span-2')).not.toBeNull();
    });

    it('pre-fills the asset selects and lists the other lines', () => {
        render(<KitCheckout {...props} />);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByRole('heading', { level: 1, name: 'Check out New hire' })).toBeInTheDocument();
        expect(assetSelect(1)).toHaveTextContent('INV-1');
        expect(assetSelect(2)).toHaveTextContent('INV-2');
        expect(screen.getByText('Office')).toBeInTheDocument();
        expect(screen.getByText('Toner')).toBeInTheDocument();
        expect(screen.getByText('10 in stock')).toBeInTheDocument();
    });

    it('offers only assets not chosen in another select, and submits the choice', () => {
        render(<KitCheckout {...props} />);
        fireEvent.click(assetSelect(2));
        expect(screen.queryByRole('option', { name: 'INV-1' })).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole('option', { name: 'INV-3' }));
        expect(assetSelect(2)).toHaveTextContent('INV-3');

        fireEvent.click(screen.getByLabelText('User'));
        fireEvent.click(screen.getByRole('option', { name: 'Nina New' }));
        fireEvent.click(screen.getByRole('button', { name: 'Check out kit' }));

        expect(post).toHaveBeenCalledWith('/app/kits/k1/checkout', { user_id: 'u1', assets: { l1: ['a1', 'a3'] }, note: '' });
    });

    it('draws the lines and the user fields in two sections', () => {
        render(<KitCheckout {...props} />);
        expect(screen.getByRole('heading', { name: 'Contents' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Check out' })).toBeInTheDocument();
        expect(screen.getByText('ThinkPad × 2')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/kits/k1');
    });

    it('disables the task button until a user is chosen', () => {
        render(<KitCheckout {...props} />);
        expect(screen.getByRole('button', { name: 'Check out kit' })).toBeDisabled();
        fireEvent.click(screen.getByLabelText('User'));
        fireEvent.click(screen.getByRole('option', { name: 'Nina New' }));
        expect(screen.getByRole('button', { name: 'Check out kit' })).toBeEnabled();
    });

    it('shows blockers and disables submit', () => {
        render(<KitCheckout {...props} blocked={['You may not check out licenses.']} />);
        const alert = screen.getByRole('alert');
        expect(alert).toHaveAttribute('data-slot', 'callout');
        expect(alert).toHaveTextContent('The kit cannot be checked out:');
        expect(alert).toHaveTextContent('You may not check out licenses.');
        expect(screen.getByRole('button', { name: 'Check out kit' })).toBeDisabled();
    });

    it('shows no blocked callout when nothing blocks the kit', () => {
        render(<KitCheckout {...props} />);
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('warns about lines without enough stock', () => {
        render(<KitCheckout {...props} lines={[...props.lines.slice(0, 2), { id: 'l3', type: 'consumable' as const, name: 'Toner', qty: 3, available: true, stock: 1 }]} />);
        expect(screen.getByText('1 in stock')).toHaveAttribute('data-tone', 'danger');
        expect(screen.getByText('4 in stock')).not.toHaveAttribute('data-tone', 'danger');
    });
});

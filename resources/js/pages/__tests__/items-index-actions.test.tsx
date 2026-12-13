import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({ url: '/app', props: {} as Record<string, unknown> }));
const router = vi.hoisted(() => ({ reload: vi.fn(), get: vi.fn(), visit: vi.fn(), delete: vi.fn() }));
vi.mock('@inertiajs/react', () => ({
    usePage: () => page,
    useForm: () => ({ data: { file: null }, setData: vi.fn(), post: vi.fn(), reset: vi.fn(), processing: false, errors: {} }),
    Link: ({ href, children, ...rest }: any) => <a href={href} {...rest}>{children}</a>,
    router,
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, actions, children }: { title: string; actions?: React.ReactNode; children: React.ReactNode }) => <div><h1>{title}</h1>{actions}{children}</div>,
}));

import Licenses from '../licenses/index';
import Accessories from '../accessories/index';
import Consumables from '../consumables/index';
import Components from '../components/index';
import Kits from '../kits/index';
import { ConfirmProvider } from '@/hooks/use-confirm';

const meta = { current_page: 1, last_page: 1, per_page: 25, total: 1 } as never;
const list = (r: Record<string, unknown>) => ({ data: [{ id: 'r1', name: 'Thing', ...r }], meta });
const stock = { image_url: null, category_name: null, manufacturer_name: null, model_number: null, location_name: null, qty: 3, remaining: 1, min_amt: null, low_stock: false };
const itemOptions = { categoryOptions: [], manufacturerOptions: [], locationOptions: [], supplierOptions: [] };

type Case = { name: string; section: string; slug: string; newLabel: string; title: string; render: () => void };
const cases: Case[] = [
    { name: 'licenses', section: 'licenses', slug: 'licenses', newLabel: 'New license', title: 'Licenses', render: () => render(<Licenses licenses={list({ category_name: null, manufacturer_name: null, licensed_to_name: null, seats: 2, free_seats: 1, low: false, expiration_date: null, expired: false }) as never} categoryOptions={[]} manufacturerOptions={[]} />) },
    { name: 'accessories', section: 'accessories', slug: 'accessories', newLabel: 'New accessory', title: 'Accessories', render: () => render(<Accessories {...itemOptions} accessories={list({ ...stock, default_purchase_cost: null, requestable: false, archived: false }) as never} />) },
    { name: 'consumables', section: 'consumables', slug: 'consumables', newLabel: 'New consumable', title: 'Consumables', render: () => render(<Consumables {...itemOptions} consumables={list({ ...stock, item_no: null, purchase_cost: null, requestable: false, archived: false }) as never} />) },
    { name: 'components', section: 'components', slug: 'components', newLabel: 'New component', title: 'Components', render: () => render(<Components {...itemOptions} components={list({ ...stock, serial: null, purchase_cost: null }) as never} />) },
    { name: 'kits', section: 'kits', slug: 'kits', newLabel: 'New kit', title: 'Kits', render: () => render(<Kits kits={list({ items_count: 2 }) as never} />) },
];

describe.each(cases)('$name index', (c) => {
    beforeEach(() => {
        page.props = { auth: { user: null, can: { [`${c.section}.create`]: true, [`${c.section}.edit`]: true, [`${c.section}.delete`]: true } } };
        router.delete.mockClear();
    });

    it('has one heading, with New in the header', () => {
        c.render();
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByRole('heading', { level: 1, name: c.title })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: c.newLabel })).toHaveAttribute('href', `/app/${c.slug}/create`);
    });

    it('names the row actions after the record', () => {
        c.render();
        expect(screen.getByRole('link', { name: 'Edit Thing' })).toHaveAttribute('href', `/app/${c.slug}/r1/edit`);
        expect(screen.getByRole('button', { name: 'Delete Thing' })).toBeInTheDocument();
    });

    it('deletes only after the question is confirmed', async () => {
        render(<ConfirmProvider />);
        c.render();
        fireEvent.click(screen.getByRole('button', { name: 'Delete Thing' }));
        const dialog = await screen.findByRole('alertdialog', { name: 'Delete Thing?' });
        expect(router.delete).not.toHaveBeenCalled();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
        await vi.waitFor(() => expect(router.delete).toHaveBeenCalledWith(`/app/${c.slug}/r1`));
    });
});

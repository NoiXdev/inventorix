import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const router = vi.hoisted(() => ({ get: vi.fn(), visit: vi.fn() }));
vi.mock('@inertiajs/react', () => ({ router }));

import { DataTable } from '../data-table';
import type { TableColumn } from '../types';

interface R { id: string; name: string; email: string }

const columns: TableColumn<R>[] = [
    { key: 'name', label: 'Name', sortable: true, cell: (r) => r.name },
    { key: 'email', label: 'Email', cell: (r) => r.email },
];
const rows: R[] = [{ id: 'a', name: 'Alpha', email: 'a@x.de' }, { id: 'b', name: 'Bravo', email: 'b@x.de' }];
const pagination = { current_page: 1, last_page: 3, per_page: 15, total: 40 };
const filters = [{ key: 'status_id', label: 'Status', options: [{ value: 's1', label: 'Ready' }] }];

const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 20)));
const at = (search: string) => window.history.replaceState({}, '', `/x${search}`);
/** The URL of the last Inertia visit, with the brackets of `filter[...]` decoded. */
const visited = () => decodeURIComponent(router.get.mock.calls.at(-1)![0] as string);
// Header labels without the sort glyph a sortable head draws.
const headers = () => screen.getAllByRole('columnheader').map((th) => th.textContent?.replace(/[↕↑↓]/g, '').trim());

type Props = Partial<Parameters<typeof DataTable<R>>[0]>;
const renderTable = (props: Props = {}) => render(
    <DataTable columns={columns} rows={rows} pagination={pagination} baseUrl="/x" getRowId={(r) => r.id} {...props} />,
);

beforeEach(() => {
    localStorage.clear();
    router.get.mockClear();
    router.visit.mockClear();
    at('');
});

describe('DataTable query parameters', () => {
    it('sorts a sortable head ascending, then descending, keeping the other params', () => {
        at('?search=lap');
        const { unmount } = renderTable();
        fireEvent.click(within(screen.getByRole('columnheader', { name: /Name/ })).getByRole('button'));
        expect(visited()).toContain('sort=name');
        expect(visited()).toContain('search=lap');
        unmount();

        at('?search=lap&sort=name');
        renderTable();
        fireEvent.click(within(screen.getByRole('columnheader', { name: /Name/ })).getByRole('button'));
        expect(visited()).toContain('sort=-name');
        expect(visited()).toContain('search=lap');
    });

    it('does not make a column without sortable a sort button', () => {
        renderTable();
        expect(within(screen.getByRole('columnheader', { name: 'Email' })).queryByRole('button')).toBeNull();
    });

    it('searches on submit and resets the page', () => {
        at('?page=3');
        renderTable();
        const box = screen.getByRole('searchbox');
        fireEvent.change(box, { target: { value: 'lap' } });
        fireEvent.keyDown(box, { key: 'Enter' });
        expect(visited()).toContain('search=lap');
        expect(visited()).toContain('page=1');
    });

    it('applies a picked filter', async () => {
        renderTable({ filters });
        fireEvent.pointerDown(screen.getByRole('combobox', { name: 'Status' }), { button: 0, ctrlKey: false, pointerType: 'mouse' });
        await settle();
        fireEvent.click(screen.getByRole('option', { name: 'Ready' }));
        await settle();
        expect(visited()).toContain('filter[status_id]=s1');
        expect(visited()).toContain('page=1');
    });

    it('builds a quick second change on the first one still in flight', async () => {
        renderTable({ filters });
        const box = screen.getByRole('searchbox');
        fireEvent.change(box, { target: { value: 'lap' } });
        fireEvent.keyDown(box, { key: 'Enter' });
        // The URL has not caught up with the search visit yet.
        fireEvent.pointerDown(screen.getByRole('combobox', { name: 'Status' }), { button: 0, ctrlKey: false, pointerType: 'mouse' });
        await settle();
        fireEvent.click(screen.getByRole('option', { name: 'Ready' }));
        await settle();
        expect(visited()).toContain('search=lap');
        expect(visited()).toContain('filter[status_id]=s1');
    });

    it('shows filters kept in the toolbar as pills and resets them', () => {
        at('?filter[start_from]=2025-01-01&filter[status_id]=s1');
        renderTable({ filters, toolbarFilters: [{ key: 'start_from', label: 'Start from' }] });
        expect(screen.getByRole('button', { name: 'Remove filter Start from: 2025-01-01' })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Reset filters' }));
        expect(visited()).not.toContain('filter[start_from]');
        expect(visited()).not.toContain('filter[status_id]');
    });

    it('shows an active filter as a removable pill', () => {
        at('?filter[status_id]=s1');
        renderTable({ filters });
        fireEvent.click(screen.getByRole('button', { name: 'Remove filter Status: Ready' }));
        expect(visited()).not.toContain('filter[status_id]');
    });

    it('changes the page size', async () => {
        renderTable();
        fireEvent.pointerDown(screen.getByRole('button', { name: /per page/i }), { button: 0, ctrlKey: false, pointerType: 'mouse' });
        await settle();
        fireEvent.click(screen.getByRole('menuitemradio', { name: /50/ }));
        await settle();
        expect(visited()).toContain('perPage=50');
        expect(visited()).toContain('page=1');
    });

    it('goes to the next page', () => {
        renderTable();
        fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
        expect(visited()).toContain('page=2');
    });
});

describe('DataTable column layout', () => {
    it('hides a column through the column menu and keeps it hidden on remount', async () => {
        const { unmount } = renderTable();
        fireEvent.click(screen.getByRole('button', { name: /Columns/ }));
        await settle();
        fireEvent.click(screen.getByRole('checkbox', { name: 'Email' }));
        await settle();
        expect(headers()).not.toContain('Email');
        expect(JSON.parse(localStorage.getItem('data-table:/x')!).visibility).toMatchObject({ email: false });
        unmount();

        renderTable();
        expect(headers()).toEqual(['Name']);
    });

    it('restores a layout saved in the previous format, order included', () => {
        localStorage.setItem('data-table:/x', JSON.stringify({ order: ['__select__', 'email', 'name', 'actions'], sizing: { name: 120 }, visibility: {} }));
        renderTable();
        expect(headers()).toEqual(['Email', 'Name']);
    });

    it('keeps the saved state of a column that is not rendered right now', async () => {
        localStorage.setItem('data-table:/x', JSON.stringify({ order: ['gated', 'email', 'name'], sizing: {}, visibility: { gated: false } }));
        renderTable();
        fireEvent.click(screen.getByRole('button', { name: /Columns/ }));
        await settle();
        fireEvent.click(screen.getByRole('checkbox', { name: 'Email' }));
        await settle();
        const saved = JSON.parse(localStorage.getItem('data-table:/x')!);
        expect(saved.visibility).toMatchObject({ gated: false, email: false });
        expect(saved.order).toEqual(['gated', 'name', 'email']);
    });

    it('stores the layout under layoutKey when given', async () => {
        renderTable({ layoutKey: 'custom' });
        fireEvent.click(screen.getByRole('button', { name: /Columns/ }));
        await settle();
        fireEvent.click(screen.getByRole('checkbox', { name: 'Email' }));
        await settle();
        expect(localStorage.getItem('data-table:custom')).not.toBeNull();
    });

    it('keeps a column with hideable false on screen and out of the menu', async () => {
        renderTable({ columns: [{ ...columns[0], hideable: false }, columns[1]] });
        fireEvent.click(screen.getByRole('button', { name: /Columns/ }));
        await settle();
        expect(screen.queryByRole('checkbox', { name: 'Name' })).toBeNull();
    });

    it('hides a defaultVisible false column until it is turned on', () => {
        renderTable({ columns: [columns[0], { ...columns[1], defaultVisible: false }] });
        expect(headers()).toEqual(['Name']);
    });
});

describe('DataTable selection', () => {
    it('shows the bulk action bar for selected rows and clears it', () => {
        const bulk = vi.fn((ids: string[]) => <button type="button">Bulk {ids.length}</button>);
        renderTable({ enableSelection: true, renderBulkActions: bulk });
        expect(screen.queryByText(/selected/)).toBeNull();

        const boxes = screen.getAllByRole('checkbox', { name: 'Select row' });
        fireEvent.click(boxes[0]);
        fireEvent.click(boxes[1]);
        expect(screen.getByText('2 selected')).toBeInTheDocument();
        expect(bulk).toHaveBeenLastCalledWith(['a', 'b'], expect.any(Function));
        expect(screen.getByRole('button', { name: 'Bulk 2' })).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Clear selection' }));
        expect(screen.queryByText(/selected/)).toBeNull();
        for (const box of screen.getAllByRole('checkbox', { name: 'Select row' })) expect(box).toHaveAttribute('aria-checked', 'false');
    });

    it('lets renderBulkActions clear the selection', () => {
        renderTable({ enableSelection: true, renderBulkActions: (_ids, clear) => <button type="button" onClick={clear}>Done</button> });
        fireEvent.click(screen.getAllByRole('checkbox', { name: 'Select row' })[0]);
        fireEvent.click(screen.getByRole('button', { name: 'Done' }));
        expect(screen.queryByText(/selected/)).toBeNull();
    });

    it('draws no selection boxes without enableSelection', () => {
        renderTable();
        expect(screen.queryAllByRole('checkbox', { name: 'Select row' })).toHaveLength(0);
    });
});

describe('DataTable rows', () => {
    const actions = (r: R) => <button type="button">Edit {r.name}</button>;

    it('visits rowHref when a row is clicked', () => {
        renderTable({ rowHref: (r) => `/x/${r.id}`, actions });
        fireEvent.click(screen.getByText('a@x.de'));
        expect(router.visit).toHaveBeenCalledWith('/x/a');
    });

    it('does not visit when a click lands inside the actions', () => {
        renderTable({ rowHref: (r) => `/x/${r.id}`, actions });
        fireEvent.click(screen.getByRole('button', { name: 'Edit Alpha' }));
        expect(router.visit).not.toHaveBeenCalled();
    });

    it('opens rowHref in a new tab on a ctrl-click', () => {
        const open = vi.spyOn(window, 'open').mockImplementation(() => null);
        renderTable({ rowHref: (r) => `/x/${r.id}` });
        fireEvent.click(screen.getByText('a@x.de'), { ctrlKey: true });
        expect(open).toHaveBeenCalledWith('/x/a', '_blank', 'noopener');
        expect(router.visit).not.toHaveBeenCalled();
        open.mockRestore();
    });

    it('does not make rows clickable without rowHref, or when it gives null', () => {
        const { unmount } = renderTable();
        fireEvent.click(screen.getByText('a@x.de'));
        unmount();
        renderTable({ rowHref: () => null });
        fireEvent.click(screen.getByText('a@x.de'));
        expect(router.visit).not.toHaveBeenCalled();
    });

    it('renders the actions cell per row', () => {
        renderTable({ actions });
        expect(screen.getByRole('button', { name: 'Edit Bravo' })).toBeInTheDocument();
    });
});

describe('DataTable embedded and rowActions', () => {
    it('embedded drops the outer card', () => {
        // The table's own wrapper is the root's only child; Brix's inner controls draw their own borders.
        const wrapper = (c: HTMLElement) => c.firstElementChild!.firstElementChild as HTMLElement;
        const { container, unmount } = renderTable();
        expect(wrapper(container).className).toContain('rounded-lg border');
        unmount();
        const embedded = renderTable({ embedded: true });
        expect(wrapper(embedded.container).className).not.toMatch(/rounded-lg|border|bg-card/);
    });

    it('rowActions draws a row menu', async () => {
        renderTable({ rowActions: () => [{ label: 'Archive row', handler: () => {} }] });
        const kebabs = screen.getAllByRole('button', { name: /actions|menu/i });
        fireEvent.pointerDown(kebabs[0], { button: 0, ctrlKey: false, pointerType: 'mouse' });
        fireEvent.click(kebabs[0]);
        await settle();
        expect(screen.getByRole('menuitem', { name: 'Archive row' })).toBeInTheDocument();
    });

    it('rowLabel names each row menu and selection box after its row', () => {
        renderTable({ rowActions: () => [{ label: 'Archive row', handler: () => {} }], rowLabel: (r) => r.name, enableSelection: true });
        expect(screen.getByRole('button', { name: 'Actions for Alpha' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Actions for Bravo' })).toBeInTheDocument();
        expect(screen.getByRole('checkbox', { name: 'Select Alpha' })).toBeInTheDocument();
    });
});

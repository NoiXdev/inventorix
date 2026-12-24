import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { router } from '@inertiajs/react';
import {
    ActiveFilters, DataTable as BrixDataTable, FilterBar, SearchField,
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
    isRowActivationTarget,
    type ActiveFilter, type DataTableColumn, type RowMenuAction, type TableSort,
} from '@noix-dev/brix-react';
import { AppPagination } from '@/components/app-pagination';
import { forgetPendingQuery, visitTable } from './use-table-query';
import { useColumnLayout, visibleKeysOf, withVisibleKeys } from './use-column-layout';
import { BulkActionBar } from './bulk-action-bar';
import type { FilterConfig, PaginationMeta, TableColumn } from './types';
import { t } from '@/lib/i18n';

interface Props<T> {
    columns: TableColumn<T>[];
    rows: T[];
    pagination: PaginationMeta;
    baseUrl: string;
    searchable?: boolean;
    filters?: FilterConfig[];
    enableSelection?: boolean;
    getRowId: (row: T) => string;
    renderBulkActions?: (ids: string[], clear: () => void) => ReactNode;
    /** When set, a click on a row's plain cells visits here (ctrl/cmd or middle click: new tab). */
    rowHref?: (row: T) => string | null;
    /** The trailing per-row actions cell, pinned to the right edge. */
    actions?: (row: T) => ReactNode;
    /** Per-row menu actions, drawn as a kebab menu by Brix. */
    rowActions?: (row: T) => RowMenuAction[];
    /** The row's name, for its kebab ("Actions for …") and its selection box ("Select …"). */
    rowLabel?: (row: T) => string;
    /** Drops the table's own card: a page card around it is the card, and the bulk bar sits inside. */
    embedded?: boolean;
    /** localStorage key for the user's column layout; defaults to `baseUrl`. */
    layoutKey?: string;
    /** Extra controls at the end of the filter bar. */
    toolbar?: ReactNode;
    /** `filter[key]` params set by controls in `toolbar`: shown as pills and cleared by "Reset filters". */
    toolbarFilters?: { key: string; label: string; format?: (value: string) => string }[];
}

const ALL = '__all__';
const PAGE_SIZES = [10, 15, 25, 50];

const toSort = (value: string | null): TableSort =>
    !value ? null : value.startsWith('-') ? { column: value.slice(1), direction: 'desc' } : { column: value, direction: 'asc' };

const fromSort = (sort: TableSort): string => (sort ? `${sort.direction === 'desc' ? '-' : ''}${sort.column}` : '');

export function DataTable<T>({
    columns, rows, pagination, baseUrl, searchable = true, filters = [], enableSelection = false,
    getRowId, renderBulkActions, rowHref, actions, rowActions, rowLabel, embedded = false, layoutKey, toolbar, toolbarFilters = [],
}: Props<T>) {
    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();
    const [search, setSearch] = useState(params.get('search') ?? '');
    const lastSearch = useRef(params.get('search') ?? '');
    const [layout, setLayout] = useColumnLayout(layoutKey ?? baseUrl);
    const [selected, setSelected] = useState<string[]>([]);

    // A table that mounts sits on a page that has loaded; nothing of an earlier page is in flight.
    useEffect(() => forgetPendingQuery(), []);

    const brixColumns: DataTableColumn[] = columns.map((c) => ({
        key: c.key,
        label: c.label,
        sortable: c.sortable,
        defaultVisible: c.defaultVisible,
        alwaysVisible: c.hideable === false,
        align: c.align === 'end' ? 'right' : c.align === 'start' ? 'left' : undefined,
    }));
    const cells = Object.fromEntries(columns.map((c) => [c.key, ({ row }: { row: T }) => c.cell(row)]));

    // Only rows on this page can be selected; a selection does not follow the user to another page.
    const pageIds = new Set(rows.map(getRowId));
    const selectedIds = selected.filter((id) => pageIds.has(id));
    const clearSelection = () => setSelected([]);

    const runSearch = (q: string) => {
        if (q === lastSearch.current) return;
        lastSearch.current = q;
        visitTable(baseUrl, { search: q });
    };

    const activeFilters: ActiveFilter[] = [
        ...(params.get('search') ? [{ id: 'search', label: t('table.search_active', { value: params.get('search') ?? '' }) }] : []),
        ...filters.flatMap((f) => {
            const value = params.get(`filter[${f.key}]`);
            if (!value) return [];
            const option = f.options.find((o) => o.value === value);
            return [{ id: `filter[${f.key}]`, label: `${f.label}: ${option?.label ?? value}` }];
        }),
        ...toolbarFilters.flatMap((f) => {
            const value = params.get(`filter[${f.key}]`);
            return value ? [{ id: `filter[${f.key}]`, label: `${f.label}: ${f.format ? f.format(value) : value}` }] : [];
        }),
    ];
    const removeFilter = (id: string) => {
        if (id === 'search') { setSearch(''); lastSearch.current = ''; }
        visitTable(baseUrl, { [id]: '' });
    };
    const resetFilters = () => {
        setSearch('');
        lastSearch.current = '';
        visitTable(baseUrl, { search: '', ...Object.fromEntries([...filters, ...toolbarFilters].map((f) => [`filter[${f.key}]`, ''])) });
    };

    // Brix activates a row on a plain click only; ctrl/cmd and middle clicks open a new tab, as before.
    const hrefOf = (e: MouseEvent<HTMLElement>): string | null => {
        if (!rowHref || !(e.target instanceof Element)) return null;
        const tr = e.target.closest('tr[data-row-key]');
        if (!tr || !isRowActivationTarget(e.nativeEvent, tr)) return null;
        const row = rows.find((r) => getRowId(r) === tr.getAttribute('data-row-key'));
        return row ? rowHref(row) : null;
    };
    const openInNewTab = (e: MouseEvent<HTMLElement>) => {
        const href = hrefOf(e);
        if (!href) return;
        e.stopPropagation();
        window.open(href, '_blank', 'noopener');
    };

    const showsFilterBar = searchable || filters.length > 0 || toolbar !== undefined;

    const bulkBar = enableSelection && renderBulkActions && selectedIds.length > 0 && (
        <BulkActionBar count={selectedIds.length} onClear={clearSelection}>
            {renderBulkActions(selectedIds, clearSelection)}
        </BulkActionBar>
    );

    return (
        <div className={embedded ? undefined : 'space-y-3'}>
            {!embedded && bulkBar}
            <div
                className={embedded ? 'pt-3' : 'overflow-hidden rounded-lg border border-border bg-card pt-3'}
                onClickCapture={(e) => { if (e.metaKey || e.ctrlKey) openInNewTab(e); }}
                onAuxClick={(e) => { if (e.button === 1) openInNewTab(e); }}
            >
                {embedded && bulkBar}
                <BrixDataTable<T>
                    flush
                    columns={brixColumns}
                    rows={rows}
                    rowKey={getRowId}
                    cells={cells}
                    actions={actions ? ({ row }) => actions(row) : undefined}
                    rowActions={rowActions}
                    rowLabel={rowLabel}
                    sort={toSort(params.get('sort'))}
                    sortCycle="asc-desc"
                    onSortChange={(s) => visitTable(baseUrl, { sort: fromSort(s) })}
                    visibleKeys={visibleKeysOf(layout, columns)}
                    onVisibleKeysChange={(keys) => setLayout((l) => withVisibleKeys(l, columns, keys))}
                    columnOrder="visibleKeys"
                    columnReorder
                    selectedKeys={enableSelection ? selectedIds : undefined}
                    onSelectedKeysChange={(keys) => setSelected(keys.map(String))}
                    rowActivatable={rowHref !== undefined}
                    onRowActivate={(row) => {
                        const href = rowHref?.(row);
                        if (href) router.visit(href);
                    }}
                    toolbar={showsFilterBar ? ({ columnMenu }) => (
                        <>
                            <FilterBar
                                label={t('table.filter_results')}
                                className="min-w-0 flex-1"
                                activeCount={activeFilters.length}
                                search={searchable ? (
                                    <SearchField
                                        label={t('common.search')}
                                        placeholder={t('common.search_placeholder')}
                                        value={search}
                                        onValueChange={setSearch}
                                        onSearch={runSearch}
                                    />
                                ) : undefined}
                                actions={toolbar}
                                active={activeFilters.length > 0 ? <ActiveFilters filters={activeFilters} onRemove={removeFilter} /> : undefined}
                                onReset={resetFilters}
                            >
                                {filters.map((f) => (
                                    <Select
                                        key={f.key}
                                        value={params.get(`filter[${f.key}]`) || ALL}
                                        onValueChange={(v) => visitTable(baseUrl, { [`filter[${f.key}]`]: v === ALL ? '' : v })}
                                    >
                                        <SelectTrigger aria-label={f.label} className="w-48">
                                            <SelectValue placeholder={f.label} />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value={ALL}>{t('table.all_of', { label: f.label })}</SelectItem>
                                            {f.options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                ))}
                            </FilterBar>
                            {columnMenu}
                        </>
                    ) : undefined}
                    footer={(
                        <AppPagination
                            currentPage={pagination.current_page}
                            lastPage={pagination.last_page}
                            total={pagination.total}
                            perPage={pagination.per_page}
                            pageSizeSwitch
                            pageButtons={embedded}
                            pageSizes={PAGE_SIZES}
                            onPageChange={(page) => visitTable(baseUrl, { page: String(page) })}
                            onPerPageChange={(size) => visitTable(baseUrl, { perPage: String(size) })}
                        />
                    )}
                />
            </div>
        </div>
    );
}

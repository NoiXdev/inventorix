import { Link, router } from '@inertiajs/react';
import { AlertTriangle, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge, Button, type RowMenuAction } from '@noix-dev/brix-react';
import { ListPage } from '@/components/page/list-page';
import { useCan } from '@/hooks/use-can';
import { useConfirm } from '@/hooks/use-confirm';
import { ImportDialog, type ImportColumn } from '@/components/import/import-dialog';
import { DataTable } from '@/components/data-table/data-table';
import { formatMoney } from '@/lib/format';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';
import type { ConsumableOptions } from './consumable-form';
import { t } from '@/lib/i18n';

interface Row {
    id: string; name: string | null; image_url: string | null;
    category_name: string | null; manufacturer_name: string | null; model_number: string | null;
    location_name: string | null; item_no: string | null; qty: number; remaining: number; min_amt: number | null; low_stock: boolean;
    purchase_cost: string | null; requestable: boolean; archived: boolean;
}

/** True for a string with more than blanks in it. */
const filled = (value: string | null | undefined): value is string => !!value && value.trim() !== '';

const dash = <span className="text-muted-foreground">—</span>;

const columns = (): TableColumn<Row>[] => [
    {
        key: 'name',
        label: t('common.name'), sortable: true,
        cell: (row) => (
            <div className="flex items-center gap-2">
                {row.image_url
                    ? <img src={row.image_url} alt="" className="h-6 w-6 rounded border object-contain" />
                    : <span className="h-6 w-6 rounded border bg-muted" aria-hidden="true" />}
                <span className="min-w-0">
                    <span className="block font-semibold">{row.name ?? '—'}</span>
                    {[row.model_number, row.manufacturer_name].some(filled) && (
                        <span className="text-muted-foreground block text-xs">{[row.model_number, row.manufacturer_name].filter(filled).join(' · ')}</span>
                    )}
                </span>
                {row.archived && <Badge>{t('assets.archived')}</Badge>}
            </div>
        ),
    },
    { key: 'category', label: t('common.category'), cell: (row) => row.category_name ?? dash },
    { key: 'manufacturer', label: t('common.manufacturer'), cell: (row) => row.manufacturer_name ?? dash },
    { key: 'model_number', label: t('stock.model_no'), sortable: true, cell: (row) => row.model_number ?? dash },
    { key: 'item_no', label: t('stock.item_no'), cell: (row) => row.item_no ?? dash },
    { key: 'location', label: t('common.location'), cell: (row) => row.location_name ?? dash },
    {
        key: 'qty', label: t('stock.available_qty'), sortable: true,
        cell: (row) => (
            <span className={row.low_stock ? 'inline-flex items-center gap-1 font-medium text-destructive' : undefined}
                title={row.low_stock ? t('stock.low_stock_title', { min: row.min_amt ?? '' }) : undefined}>
                {row.low_stock && <AlertTriangle className="h-4 w-4" aria-label={t('stock.low_stock')} />}
                {row.remaining} / {row.qty}
            </span>
        ),
    },
    { key: 'min_amt', label: t('stock.min'), cell: (row) => row.min_amt ?? dash },
    {
        key: 'purchase_cost', label: t('common.cost'), sortable: true,
        cell: (row) => row.purchase_cost === null ? dash : formatMoney(row.purchase_cost),
    },
];

const archivedOptions = () => [{ value: '0', label: t('assets.active') }, { value: '1', label: t('assets.archived') }];

export default function ConsumablesIndex({ consumables, importColumns = [], ...options }: ConsumableOptions & { consumables: { data: Row[]; meta: PaginationMeta }; importColumns?: ImportColumn[] }) {
    const can = useCan();
    const ask = useConfirm();

    const remove = async (row: Row) => {
        if (await ask({ title: t('stock.delete_title', { name: row.name ?? t('consumables.this_item') }), confirmLabel: t('common.delete'), destructive: true })) router.delete(`/app/consumables/${row.id}`);
    };

    const rowLabel = (row: Row): string => row.name ?? t('consumables.singular');

    const rowActions = (row: Row): RowMenuAction[] => [
        ...(can('consumables.edit') ? [{ label: t('common.edit'), icon: Pencil, href: `/app/consumables/${row.id}/edit` }] : []),
        ...(can('consumables.delete') ? [{ label: t('common.delete'), icon: Trash2, danger: true, handler: () => void remove(row) }] : []),
    ];
    const hasRowMenu = can('consumables.edit') || can('consumables.delete');

    const filters = [
        { key: 'category_id', label: t('common.category'), options: options.categoryOptions },
        { key: 'manufacturer_id', label: t('common.manufacturer'), options: options.manufacturerOptions },
        { key: 'location_id', label: t('common.location'), options: options.locationOptions },
        { key: 'archived', label: t('common.status'), options: archivedOptions() },
    ].filter((f) => f.options.length > 0);

    return (
        <ListPage title={t('consumables.title')} breadcrumbs={[{ label: t('consumables.title') }]} count={consumables.meta.total}
            actions={(
                <>
                    <ImportDialog area="consumables" label={t('consumables.import_label')} columns={importColumns} canImport={can('import') && can('consumables.create')} />
                    {can('consumables.create') && <Button asChild><Link href="/app/consumables/create"><Plus className="h-4 w-4" /> {t('consumables.new')}</Link></Button>}
                </>
            )}>
            <DataTable columns={columns()} rows={consumables.data} pagination={consumables.meta} baseUrl="/app/consumables" filters={filters}
                rowHref={(r) => `/app/consumables/${r.id}`} getRowId={(r) => r.id}
                rowActions={hasRowMenu ? rowActions : undefined} rowLabel={rowLabel} embedded />
        </ListPage>
    );
}

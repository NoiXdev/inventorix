import { Link, router } from '@inertiajs/react';
import { AlertTriangle, Pencil, Trash2 } from 'lucide-react';
import { Badge, Button } from '@noix-dev/brix-react';
import AppLayout from '@/layouts/app-layout';
import { Can } from '@/components/can';
import { useCan } from '@/hooks/use-can';
import { useConfirm } from '@/hooks/use-confirm';
import { ImportDialog, type ImportColumn } from '@/components/import/import-dialog';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';
import type { ConsumableOptions } from './consumable-form';

interface Row {
    id: string; name: string | null; image_url: string | null;
    category_name: string | null; manufacturer_name: string | null; model_number: string | null;
    location_name: string | null; item_no: string | null; qty: number; remaining: number; min_amt: number | null; low_stock: boolean;
    purchase_cost: string | null; requestable: boolean; archived: boolean;
}

const dash = <span className="text-muted-foreground">—</span>;
const money = new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const columns: TableColumn<Row>[] = [
    {
        key: 'name',
        label: 'Name', sortable: true,
        cell: (row) => (
            <div className="flex items-center gap-2">
                {row.image_url
                    ? <img src={row.image_url} alt="" className="h-6 w-6 rounded border object-contain" />
                    : <span className="h-6 w-6 rounded border bg-muted" aria-hidden="true" />}
                <span>{row.name ?? '—'}</span>
                {row.archived && <Badge>Archived</Badge>}
            </div>
        ),
    },
    { key: 'category', label: 'Category', cell: (row) => row.category_name ?? dash },
    { key: 'manufacturer', label: 'Manufacturer', cell: (row) => row.manufacturer_name ?? dash },
    { key: 'model_number', label: 'Model no.', sortable: true, cell: (row) => row.model_number ?? dash },
    { key: 'item_no', label: 'Item no.', cell: (row) => row.item_no ?? dash },
    { key: 'location', label: 'Location', cell: (row) => row.location_name ?? dash },
    {
        key: 'qty', label: 'Available / qty', sortable: true,
        cell: (row) => (
            <span className={row.low_stock ? 'inline-flex items-center gap-1 font-medium text-destructive' : undefined}
                title={row.low_stock ? `At or below the minimum of ${row.min_amt}` : undefined}>
                {row.low_stock && <AlertTriangle className="h-4 w-4" aria-label="Low stock" />}
                {row.remaining} / {row.qty}
            </span>
        ),
    },
    { key: 'min_amt', label: 'Min', cell: (row) => row.min_amt ?? dash },
    {
        key: 'purchase_cost', label: 'Cost', sortable: true,
        cell: (row) => row.purchase_cost === null ? dash : money.format(Number(row.purchase_cost)),
    },
];

const ARCHIVED_OPTIONS = [{ value: '0', label: 'Active' }, { value: '1', label: 'Archived' }];

export default function ConsumablesIndex({ consumables, importColumns = [], ...options }: ConsumableOptions & { consumables: { data: Row[]; meta: PaginationMeta }; importColumns?: ImportColumn[] }) {
    const can = useCan();
    const ask = useConfirm();

    const remove = async (row: Row) => {
        if (await ask({ title: `Delete ${row.name ?? 'this consumable'}?`, confirmLabel: 'Delete', destructive: true })) router.delete(`/app/consumables/${row.id}`);
    };

    const rowActions = (row: Row) => {
        const name = row.name ?? 'consumable';
        return (
            <div className="flex justify-end gap-1">
                <Can permission="consumables.edit"><Button asChild variant="ghost" size="icon" aria-label={`Edit ${name}`} tooltip><Link href={`/app/consumables/${row.id}/edit`}><Pencil className="h-4 w-4" /></Link></Button></Can>
                <Can permission="consumables.delete"><Button variant="ghost" size="icon" aria-label={`Delete ${name}`} tooltip onClick={() => void remove(row)}><Trash2 className="h-4 w-4" /></Button></Can>
            </div>
        );
    };

    const filters = [
        { key: 'category_id', label: 'Category', options: options.categoryOptions },
        { key: 'manufacturer_id', label: 'Manufacturer', options: options.manufacturerOptions },
        { key: 'location_id', label: 'Location', options: options.locationOptions },
        { key: 'archived', label: 'Status', options: ARCHIVED_OPTIONS },
    ].filter((f) => f.options.length > 0);

    return (
        <AppLayout title="Consumables" breadcrumbs={[{ label: 'Consumables' }]}
            actions={(
                <>
                    <ImportDialog area="consumables" label="consumables" columns={importColumns} canImport={can('import') && can('consumables.create')} />
                    <Can permission="consumables.create"><Button asChild><Link href="/app/consumables/create">New consumable</Link></Button></Can>
                </>
            )}>
            <DataTable columns={columns} rows={consumables.data} pagination={consumables.meta} baseUrl="/app/consumables" filters={filters}
                rowHref={(r) => `/app/consumables/${r.id}`} getRowId={(r) => r.id} actions={rowActions} />
        </AppLayout>
    );
}

import { Link, router } from '@inertiajs/react';
import { AlertTriangle, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@noix-dev/brix-react';
import AppLayout from '@/layouts/app-layout';
import { Can } from '@/components/can';
import { useCan } from '@/hooks/use-can';
import { useConfirm } from '@/hooks/use-confirm';
import { ImportDialog, type ImportColumn } from '@/components/import/import-dialog';
import { DataTable } from '@/components/data-table/data-table';
import { formatMoney } from '@/lib/format';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';
import type { ComponentOptions } from './component-form';
import { t } from '@/lib/i18n';

interface Row {
    id: string; name: string | null; image_url: string | null;
    category_name: string | null; manufacturer_name: string | null; model_number: string | null;
    location_name: string | null; serial: string | null; qty: number; remaining: number; min_amt: number | null; low_stock: boolean;
    purchase_cost: string | null;
}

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
                <span>{row.name ?? '—'}</span>
            </div>
        ),
    },
    { key: 'category', label: t('common.category'), cell: (row) => row.category_name ?? dash },
    { key: 'manufacturer', label: t('common.manufacturer'), cell: (row) => row.manufacturer_name ?? dash },
    { key: 'model_number', label: t('stock.model_no'), sortable: true, cell: (row) => row.model_number ?? dash },
    { key: 'serial', label: t('common.serial'), sortable: true, cell: (row) => row.serial ?? dash },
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

export default function ComponentsIndex({ components, importColumns = [], ...options }: ComponentOptions & { components: { data: Row[]; meta: PaginationMeta }; importColumns?: ImportColumn[] }) {
    const can = useCan();
    const ask = useConfirm();

    const remove = async (row: Row) => {
        if (await ask({ title: t('stock.delete_title', { name: row.name ?? t('components.this_item') }), confirmLabel: t('common.delete'), destructive: true })) router.delete(`/app/components/${row.id}`);
    };

    const rowActions = (row: Row) => {
        const name = row.name ?? t('components.item_fallback');
        return (
            <div className="flex justify-end gap-1">
                <Can permission="components.edit"><Button asChild variant="ghost" size="icon" aria-label={t('assets.edit_name', { name })} tooltip><Link href={`/app/components/${row.id}/edit`}><Pencil className="h-4 w-4" /></Link></Button></Can>
                <Can permission="components.delete"><Button variant="ghost" size="icon" aria-label={t('assets.delete_name', { name })} tooltip onClick={() => void remove(row)}><Trash2 className="h-4 w-4" /></Button></Can>
            </div>
        );
    };

    const filters = [
        { key: 'category_id', label: t('common.category'), options: options.categoryOptions },
        { key: 'manufacturer_id', label: t('common.manufacturer'), options: options.manufacturerOptions },
        { key: 'location_id', label: t('common.location'), options: options.locationOptions },
    ].filter((f) => f.options.length > 0);

    return (
        <AppLayout title={t('components.title')} breadcrumbs={[{ label: t('components.title') }]}
            actions={(
                <>
                    <ImportDialog area="components" label={t('components.import_label')} columns={importColumns} canImport={can('import') && can('components.create')} />
                    <Can permission="components.create"><Button asChild><Link href="/app/components/create">{t('components.new')}</Link></Button></Can>
                </>
            )}>
            <DataTable columns={columns()} rows={components.data} pagination={components.meta} baseUrl="/app/components" filters={filters}
                rowHref={(r) => `/app/components/${r.id}`} getRowId={(r) => r.id} actions={rowActions} />
        </AppLayout>
    );
}

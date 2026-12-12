import { Link, router } from '@inertiajs/react';
import { Pencil, Trash2 } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Badge, Button } from '@noix-dev/brix-react';
import { useConfirm } from '@/hooks/use-confirm';
import { Can } from '@/components/can';
import { useCan } from '@/hooks/use-can';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';

interface Row {
    id: string; name: string; model_number: string | null; image_url: string | null;
    manufacturer_id: string; manufacturer_name: string | null; category_name: string | null; assets_count: number;
}
type Option = { value: string; label: string };

const columns: TableColumn<Row>[] = [
    {
        key: 'asset_models.name', label: 'Name', sortable: true,
        cell: (row) => (
            <div className="flex items-center gap-2">
                {row.image_url
                    ? <img src={row.image_url} alt="" className="h-6 w-6 rounded border object-contain" />
                    : <span className="h-6 w-6 rounded border bg-muted" aria-hidden="true" />}
                <span>{row.name}</span>
            </div>
        ),
    },
    { key: 'asset_models.model_number', label: 'Model number', sortable: true,
      cell: (row) => row.model_number ?? '—' },
    { key: 'manufacturer_name', label: 'Manufacturer', sortable: true,
      cell: (row) => row.manufacturer_name ?? '—' },
    { key: 'category_name', label: 'Category', sortable: true,
      cell: (row) => row.category_name ?? '—' },
    { key: 'assets_count', label: 'Assets', sortable: true,
      cell: (row) => <Badge>{row.assets_count}</Badge> },
];

interface Props { assetModels: { data: Row[]; meta: PaginationMeta }; manufacturerOptions: Option[]; categoryOptions: Option[]; }

export default function AssetModelsIndex({ assetModels, manufacturerOptions, categoryOptions }: Props) {
    const ask = useConfirm();
    const remove = async (row: Row) => {
        if (await ask({ title: `Delete ${row.name}?`, confirmLabel: 'Delete', destructive: true })) router.delete(`/app/asset-models/${row.id}`);
    };

    const rowActions = (row: Row) => {
        const name = row.name;
        return (
            <div className="flex justify-end gap-1">
                <Can permission="models.edit"><Button asChild variant="ghost" size="icon" aria-label={`Edit ${name}`} tooltip><Link href={`/app/asset-models/${row.id}/edit`}><Pencil className="h-4 w-4" /></Link></Button></Can>
                <Can permission="models.delete"><Button variant="ghost" size="icon" aria-label={`Delete ${name}`} tooltip onClick={() => void remove(row)}><Trash2 className="h-4 w-4" /></Button></Can>
            </div>
        );
    };
    const can = useCan();
    return (
        <AppLayout title="Asset models" breadcrumbs={[{ label: 'Asset models' }]}
            actions={<Can permission="models.create"><Button asChild><Link href="/app/asset-models/create">New asset model</Link></Button></Can>}>
            <DataTable
                columns={columns}
                rows={assetModels.data}
                pagination={assetModels.meta}
                baseUrl="/app/asset-models"
                rowHref={can('models.edit') ? (r) => `/app/asset-models/${r.id}/edit` : undefined}
                filters={[
                    { key: 'manufacturer_id', label: 'Manufacturer', options: manufacturerOptions },
                    { key: 'category_id', label: 'Category', options: categoryOptions },
                ]} getRowId={(r) => r.id} actions={rowActions}
            />
        </AppLayout>
    );
}

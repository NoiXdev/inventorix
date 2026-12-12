import { Link, router } from '@inertiajs/react';
import { Pencil, Trash2 } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Badge, Button } from '@noix-dev/brix-react';
import { useConfirm } from '@/hooks/use-confirm';
import { Can } from '@/components/can';
import { useCan } from '@/hooks/use-can';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';

interface Row { id: string; name: string; image_url: string | null; models_count: number; assets_count: number; }

const columns: TableColumn<Row>[] = [
    {
        key: 'name',
        label: 'Name', sortable: true,
        cell: (row) => (
            <div className="flex items-center gap-2">
                {row.image_url
                    ? <img src={row.image_url} alt="" className="h-6 w-6 rounded border object-contain" />
                    : <span className="h-6 w-6 rounded border bg-muted" aria-hidden="true" />}
                <span>{row.name}</span>
            </div>
        ),
    },
    { key: 'models_count', label: 'Models', sortable: true, cell: (row) => <Badge>{row.models_count}</Badge> },
    { key: 'assets_count', label: 'Assets', cell: (row) => <Badge>{row.assets_count}</Badge> },
];

export default function ManufacturersIndex({ manufacturers }: { manufacturers: { data: Row[]; meta: PaginationMeta } }) {
    const ask = useConfirm();
    const remove = async (row: Row) => {
        if (await ask({ title: `Delete ${row.name}?`, confirmLabel: 'Delete', destructive: true })) router.delete(`/app/manufacturers/${row.id}`);
    };

    const rowActions = (row: Row) => {
        const name = row.name;
        return (
            <div className="flex justify-end gap-1">
                <Can permission="manufacturers.edit"><Button asChild variant="ghost" size="icon" aria-label={`Edit ${name}`} tooltip><Link href={`/app/manufacturers/${row.id}/edit`}><Pencil className="h-4 w-4" /></Link></Button></Can>
                <Can permission="manufacturers.delete"><Button variant="ghost" size="icon" aria-label={`Delete ${name}`} tooltip onClick={() => void remove(row)}><Trash2 className="h-4 w-4" /></Button></Can>
            </div>
        );
    };
    const can = useCan();
    return (
        <AppLayout title="Manufacturers" breadcrumbs={[{ label: 'Manufacturers' }]}
            actions={<Can permission="manufacturers.create"><Button asChild><Link href="/app/manufacturers/create">New manufacturer</Link></Button></Can>}>
            <DataTable
                columns={columns}
                rows={manufacturers.data}
                pagination={manufacturers.meta}
                baseUrl="/app/manufacturers"
                rowHref={can('manufacturers.edit') ? (r) => `/app/manufacturers/${r.id}/edit` : undefined} getRowId={(r) => r.id} actions={rowActions}
            />
        </AppLayout>
    );
}

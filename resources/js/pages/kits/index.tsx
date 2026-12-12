import { Link, router } from '@inertiajs/react';
import { Pencil, Trash2 } from 'lucide-react';
import { Button } from '@noix-dev/brix-react';
import AppLayout from '@/layouts/app-layout';
import { Can } from '@/components/can';
import { useConfirm } from '@/hooks/use-confirm';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';

interface Row { id: string; name: string; items_count: number }

const columns: TableColumn<Row>[] = [
    { key: 'name', label: 'Name', sortable: true, cell: (r) => r.name },
    { key: 'items_count', label: 'Lines', cell: (r) => r.items_count },
];

export default function KitsIndex({ kits }: { kits: { data: Row[]; meta: PaginationMeta } }) {
    const ask = useConfirm();

    const remove = async (row: Row) => {
        if (await ask({ title: `Delete ${row.name}?`, confirmLabel: 'Delete', destructive: true })) router.delete(`/app/kits/${row.id}`);
    };

    const rowActions = (row: Row) => {
        const { name } = row;
        return (
            <div className="flex justify-end gap-1">
                <Can permission="kits.edit"><Button asChild variant="ghost" size="icon" aria-label={`Edit ${name}`} tooltip><Link href={`/app/kits/${row.id}/edit`}><Pencil className="h-4 w-4" /></Link></Button></Can>
                <Can permission="kits.delete"><Button variant="ghost" size="icon" aria-label={`Delete ${name}`} tooltip onClick={() => void remove(row)}><Trash2 className="h-4 w-4" /></Button></Can>
            </div>
        );
    };

    return (
        <AppLayout title="Kits" breadcrumbs={[{ label: 'Kits' }]}
            actions={<Can permission="kits.create"><Button asChild><Link href="/app/kits/create">New kit</Link></Button></Can>}>
            <DataTable columns={columns} rows={kits.data} pagination={kits.meta} baseUrl="/app/kits" rowHref={(r) => `/app/kits/${r.id}`} getRowId={(r) => r.id} actions={rowActions} />
        </AppLayout>
    );
}

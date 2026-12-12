import { Link, router, usePage } from '@inertiajs/react';
import { Pencil, Trash2 } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Button, Callout } from '@noix-dev/brix-react';
import { useConfirm } from '@/hooks/use-confirm';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';

type Row = { id: string; name: string; users_count: number; summary: string };

const columns: TableColumn<Row>[] = [
    { key: 'name', label: 'Name', sortable: true, cell: (r) => r.name },
    { key: 'users_count', label: 'Users', sortable: true, cell: (r) => r.users_count },
    { key: 'summary', label: 'Permissions', cell: (r) => r.summary },
];

export default function GroupsIndex({ groups }: { groups: { data: Row[]; meta: PaginationMeta } }) {
    const ask = useConfirm();
    const remove = async (row: Row) => {
        if (await ask({ title: `Delete ${row.name}?`, description: 'Its members lose the permissions it grants.', confirmLabel: 'Delete', destructive: true })) router.delete(`/app/groups/${row.id}`);
    };

    const rowActions = (row: Row) => {
        const name = row.name;
        return (
            <div className="flex justify-end gap-1">
                <Button asChild variant="ghost" size="icon" aria-label={`Edit ${name}`} tooltip><Link href={`/app/groups/${row.id}/edit`}><Pencil className="h-4 w-4" /></Link></Button>
                <Button variant="ghost" size="icon" aria-label={`Delete ${name}`} tooltip onClick={() => void remove(row)}><Trash2 className="h-4 w-4" /></Button>
            </div>
        );
    };
    // Deleting the last superuser group fails with a validation error under `group`.
    const deleteError = (usePage().props.errors as Record<string, string> | undefined)?.group;

    return (
        <AppLayout title="Groups" breadcrumbs={[{ label: 'Settings', href: '/app/settings' }, { label: 'Groups' }]}
            actions={<Button asChild><Link href="/app/groups/create">New group</Link></Button>}>
            {deleteError && <Callout tone="danger" role="alert" className="mb-4">{deleteError}</Callout>}
            <DataTable columns={columns} rows={groups.data} pagination={groups.meta} baseUrl="/app/groups" rowHref={(r) => `/app/groups/${r.id}/edit`} getRowId={(r) => r.id} actions={rowActions} />
        </AppLayout>
    );
}

import { Link, router, usePage } from '@inertiajs/react';
import { Pencil, Trash2 } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';

type Row = { id: string; name: string; users_count: number; summary: string };

const columns: TableColumn<Row>[] = [
    { key: 'name', label: 'Name', sortable: true, cell: (r) => r.name },
    { key: 'users_count', label: 'Users', sortable: true, cell: (r) => r.users_count },
    { key: 'summary', label: 'Permissions', cell: (r) => r.summary },
];

const rowActions = (row: Row) => (
    <div className="flex justify-end gap-1">
        <Button asChild variant="ghost" size="icon"><Link href={`/app/groups/${row.id}/edit`}><Pencil className="h-4 w-4" /></Link></Button>
        <Button variant="ghost" size="icon" onClick={() => { if (confirm(`Delete ${row.name}? Its members lose the permissions it grants.`)) router.delete(`/app/groups/${row.id}`); }}><Trash2 className="h-4 w-4" /></Button>
    </div>
);

export default function GroupsIndex({ groups }: { groups: { data: Row[]; meta: PaginationMeta } }) {
    // Deleting the last superuser group fails with a validation error under `group`.
    const deleteError = (usePage().props.errors as Record<string, string> | undefined)?.group;

    return (
        <AppLayout title="Groups" breadcrumbs={[{ label: 'Settings', href: '/app/settings' }, { label: 'Groups' }]}>
            <div className="mb-6 flex items-center justify-between">
                <h1 className="text-2xl font-semibold">Groups</h1>
                <Button asChild><Link href="/app/groups/create">New group</Link></Button>
            </div>
            {deleteError && (
                <div role="alert" className="mb-4 rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                    {deleteError}
                </div>
            )}
            <DataTable columns={columns} rows={groups.data} pagination={groups.meta} baseUrl="/app/groups" rowHref={(r) => `/app/groups/${r.id}/edit`} getRowId={(r) => r.id} actions={rowActions} />
        </AppLayout>
    );
}

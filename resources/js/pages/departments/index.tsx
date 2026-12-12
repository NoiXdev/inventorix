import { Link, router } from '@inertiajs/react';
import { Pencil, Trash2 } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@noix-dev/brix-react';
import { useConfirm } from '@/hooks/use-confirm';
import { Can } from '@/components/can';
import { useCan } from '@/hooks/use-can';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';
import type { Option } from './department-form';

interface Row {
    id: string; name: string; manager_name: string | null; location_name: string | null; users_count: number;
}

const dash = <span className="text-muted-foreground">—</span>;

/** The users count, linking to the users list filtered to the department (as the user page does). */
function UsersCount({ row }: { row: Row }) {
    const can = useCan();
    if (!can('users.view')) return <>{row.users_count}</>;
    return <Link className="underline" href={`/app/users?filter[department_id]=${row.id}`}>{row.users_count}</Link>;
}

const columns: TableColumn<Row>[] = [
    { key: 'name', label: 'Name', sortable: true, cell: (r) => r.name },
    { key: 'manager_name', label: 'Manager', cell: (row) => row.manager_name ?? dash },
    { key: 'location_name', label: 'Location', cell: (row) => row.location_name ?? dash },
    { key: 'users_count', label: 'Users', sortable: true, cell: (row) => <UsersCount row={row} /> },
];

export default function DepartmentsIndex({ departments, locationOptions }: { departments: { data: Row[]; meta: PaginationMeta }; locationOptions: Option[] }) {
    const ask = useConfirm();
    const remove = async (row: Row) => {
        if (await ask({ title: `Delete ${row.name}?`, confirmLabel: 'Delete', destructive: true })) router.delete(`/app/departments/${row.id}`);
    };

    const rowActions = (row: Row) => {
        const name = row.name;
        return (
            <div className="flex justify-end gap-1">
                <Can permission="departments.edit"><Button asChild variant="ghost" size="icon" aria-label={`Edit ${name}`} tooltip><Link href={`/app/departments/${row.id}/edit`}><Pencil className="h-4 w-4" /></Link></Button></Can>
                <Can permission="departments.delete"><Button variant="ghost" size="icon" aria-label={`Delete ${name}`} tooltip onClick={() => void remove(row)}><Trash2 className="h-4 w-4" /></Button></Can>
            </div>
        );
    };
    const can = useCan();
    return (
        <AppLayout title="Departments" breadcrumbs={[{ label: 'Departments' }]}
            actions={<Can permission="departments.create"><Button asChild><Link href="/app/departments/create">New department</Link></Button></Can>}>
            <DataTable columns={columns} rows={departments.data} pagination={departments.meta} baseUrl="/app/departments"
                filters={locationOptions.length > 0 ? [{ key: 'location_id', label: 'Locations', options: locationOptions }] : []}
                rowHref={can('departments.edit') ? (r) => `/app/departments/${r.id}/edit` : undefined} getRowId={(r) => r.id} actions={rowActions} />
        </AppLayout>
    );
}

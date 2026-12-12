import { Link, router } from '@inertiajs/react';
import { Eye, KeyRound, Pencil, Trash2 } from 'lucide-react';
import { notify } from '@/lib/notify';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Can } from '@/components/can';
import { Badge } from '@/components/ui/badge';
import { useCan } from '@/hooks/use-can';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';

interface Option { value: string; label: string }
interface Row {
    id: string; name: string | null; email: string | null; login_enabled: boolean; assets_count: number;
    employee_num?: string | null; jobtitle?: string | null; department_name?: string | null; location_name?: string | null;
}

const columns: TableColumn<Row>[] = [
    { key: 'name', label: 'Name', sortable: true, cell: (row) => row.name ?? '—' },
    { key: 'email', label: 'Email', sortable: true, cell: (row) => row.email ?? '—' },
    { key: 'employee_num', label: 'Employee no.', sortable: true, cell: (row) => row.employee_num ?? '—' },
    { key: 'jobtitle', label: 'Job title', sortable: true, cell: (row) => row.jobtitle ?? '—' },
    { key: 'department_name', label: 'Department', cell: (row) => row.department_name ?? '—' },
    { key: 'location_name', label: 'Location', cell: (row) => row.location_name ?? '—' },
    { key: 'login_enabled', label: 'Login', sortable: true, cell: (row) => (
        <Badge variant={row.login_enabled ? 'default' : 'secondary'}>{row.login_enabled ? 'Enabled' : 'Disabled'}</Badge>
    ) },
    { key: 'assets_count', label: 'Assets', sortable: true, cell: (row) => <Badge variant="secondary">{row.assets_count}</Badge> },
];

const rowActions = (row: Row) => (
    <div className="flex justify-end gap-1">
        <Button asChild variant="ghost" size="icon"><Link href={`/app/users/${row.id}`}><Eye className="h-4 w-4" /></Link></Button>
        <Can permission="users.edit"><Button asChild variant="ghost" size="icon"><Link href={`/app/users/${row.id}/edit`}><Pencil className="h-4 w-4" /></Link></Button></Can>
        <Can permission="users.delete"><Button variant="ghost" size="icon" onClick={() => { if (confirm(`Delete ${row.name ?? row.email}?`)) router.delete(`/app/users/${row.id}`, { onError: (errors) => notify.error(errors.user ?? 'Could not delete the user.') }); }}><Trash2 className="h-4 w-4" /></Button></Can>
    </div>
);

interface IndexProps {
    users: { data: Row[]; meta: PaginationMeta };
    departmentOptions?: Option[]; locationOptions?: Option[]; managerOptions?: Option[];
}

export default function UsersIndex({ users, departmentOptions = [], locationOptions = [], managerOptions = [] }: IndexProps) {
    const can = useCan();
    const filters = [
        { key: 'department_id', label: 'Department', options: departmentOptions },
        { key: 'location_id', label: 'Location', options: locationOptions },
        { key: 'manager_id', label: 'Manager', options: managerOptions },
    ].filter((f) => f.options.length > 0);

    return (
        <AppLayout title="Users" breadcrumbs={[{ label: 'Users' }]}>
            <div className="mb-6 flex items-center justify-between">
                <h1 className="text-2xl font-semibold">Users</h1>
                <Can permission="users.create"><Button asChild><Link href="/app/users/create">New user</Link></Button></Can>
            </div>
            <DataTable columns={columns} rows={users.data} pagination={users.meta} baseUrl="/app/users"
                filters={filters} actions={rowActions}
                rowHref={(r) => `/app/users/${r.id}`}
                enableSelection={can('users.edit')}
                getRowId={(r) => r.id}
                renderBulkActions={(ids, clear) => can('users.edit') ? (
                    <Button size="sm" variant="outline" onClick={() => router.post('/app/users/bulk-enable-login', { ids }, { preserveScroll: true, onSuccess: clear, onError: (e) => notify.error(e.ids ?? 'Could not enable login.') })}>
                        <KeyRound className="h-4 w-4" /> Enable login ({ids.length})
                    </Button>
                ) : null} />
        </AppLayout>
    );
}

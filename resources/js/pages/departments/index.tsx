import { Link, router } from '@inertiajs/react';
import { t } from '@/lib/i18n';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { ListPage } from '@/components/page/list-page';
import { Button, type RowMenuAction } from '@noix-dev/brix-react';
import { useConfirm } from '@/hooks/use-confirm';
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

const columns = (): TableColumn<Row>[] => [
    { key: 'name', label: t('common.name'), sortable: true, cell: (r) => <span className="font-semibold">{r.name}</span> },
    { key: 'manager_name', label: t('common.manager'), cell: (row) => row.manager_name ?? dash },
    { key: 'location_name', label: t('common.location'), cell: (row) => row.location_name ?? dash },
    { key: 'users_count', label: t('common.users'), sortable: true, cell: (row) => <UsersCount row={row} /> },
];

export default function DepartmentsIndex({ departments, locationOptions }: { departments: { data: Row[]; meta: PaginationMeta }; locationOptions: Option[] }) {
    const ask = useConfirm();
    const remove = async (row: Row) => {
        if (await ask({ title: t('stock.delete_title', { name: row.name }), confirmLabel: t('common.delete'), destructive: true })) router.delete(`/app/departments/${row.id}`);
    };

    const can = useCan();
    const rowLabel = (row: Row): string => row.name;
    const rowActions = (row: Row): RowMenuAction[] => [
        ...(can('departments.edit') ? [{ label: t('common.edit'), icon: Pencil, href: `/app/departments/${row.id}/edit` }] : []),
        ...(can('departments.delete') ? [{ label: t('common.delete'), icon: Trash2, danger: true, handler: () => void remove(row) }] : []),
    ];
    const hasRowMenu = can('departments.edit') || can('departments.delete');
    return (
        <ListPage title={t('nav.item.departments')} breadcrumbs={[{ label: t('nav.item.departments') }]} count={departments.meta.total}
            actions={can('departments.create') && <Button asChild><Link href="/app/departments/create"><Plus className="h-4 w-4" /> {t('departments.new')}</Link></Button>}>
            <DataTable columns={columns()} rows={departments.data} pagination={departments.meta} baseUrl="/app/departments"
                filters={locationOptions.length > 0 ? [{ key: 'location_id', label: t('nav.item.locations'), options: locationOptions }] : []}
                rowHref={can('departments.edit') ? (r) => `/app/departments/${r.id}/edit` : undefined} getRowId={(r) => r.id}
                rowActions={hasRowMenu ? rowActions : undefined} rowLabel={rowLabel} embedded />
        </ListPage>
    );
}

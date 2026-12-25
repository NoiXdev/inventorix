import { Link, router } from '@inertiajs/react';
import { t } from '@/lib/i18n';
import { KeyRound, Pencil, Plus, Trash2 } from 'lucide-react';
import { notify } from '@/lib/notify';
import { Badge, Button, type RowMenuAction } from '@noix-dev/brix-react';
import { ListPage } from '@/components/page/list-page';
import { useCan } from '@/hooks/use-can';
import { useConfirm } from '@/hooks/use-confirm';
import { ImportDialog, type ImportColumn } from '@/components/import/import-dialog';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';

interface Option { value: string; label: string }
interface Row {
    id: string; name: string | null; email: string | null; login_enabled: boolean; assets_count: number;
    employee_num?: string | null; jobtitle?: string | null; department_name?: string | null; location_name?: string | null;
}

const columns = (): TableColumn<Row>[] => [
    { key: 'name', label: t('common.name'), sortable: true, cell: (row) => row.name ? <span className="font-semibold">{row.name}</span> : <span className="text-muted-foreground">—</span> },
    { key: 'email', label: t('form.email'), sortable: true, cell: (row) => row.email ?? '—' },
    { key: 'employee_num', label: t('users.employee_no'), sortable: true, cell: (row) => row.employee_num ?? '—' },
    { key: 'jobtitle', label: t('users.job_title'), sortable: true, cell: (row) => row.jobtitle ?? '—' },
    { key: 'department_name', label: t('common.department'), cell: (row) => row.department_name ?? '—' },
    { key: 'location_name', label: t('common.location'), cell: (row) => row.location_name ?? '—' },
    { key: 'login_enabled', label: t('users.login'), sortable: true, cell: (row) => (
        <Badge tone={row.login_enabled ? 'success' : 'neutral'}>{row.login_enabled ? t('users.enabled') : t('users.disabled')}</Badge>
    ) },
    { key: 'assets_count', label: t('common.assets'), sortable: true, cell: (row) => <Badge>{row.assets_count}</Badge> },
];

interface IndexProps {
    users: { data: Row[]; meta: PaginationMeta };
    departmentOptions?: Option[]; locationOptions?: Option[]; managerOptions?: Option[];
    /** Columns for the import dialog; empty when the user may not import. */
    importColumns?: ImportColumn[];
}

export default function UsersIndex({ users, departmentOptions = [], locationOptions = [], managerOptions = [], importColumns = [] }: IndexProps) {
    const can = useCan();
    const ask = useConfirm();

    const rowLabel = (row: Row): string => row.name ?? row.email ?? t('users.item_fallback');

    const remove = async (row: Row) => {
        if (await ask({ title: t('stock.delete_title', { name: rowLabel(row) }), confirmLabel: t('common.delete'), destructive: true })) {
            router.delete(`/app/users/${row.id}`, { onError: (errors) => notify.error(errors.user ?? t('users.delete_failed')) });
        }
    };

    const rowActions = (row: Row): RowMenuAction[] => [
        ...(can('users.edit') ? [{ label: t('common.edit'), icon: Pencil, href: `/app/users/${row.id}/edit` }] : []),
        ...(can('users.delete') ? [{ label: t('common.delete'), icon: Trash2, danger: true, handler: () => void remove(row) }] : []),
    ];
    const hasRowMenu = can('users.edit') || can('users.delete');

    const filters = [
        { key: 'department_id', label: t('common.department'), options: departmentOptions },
        { key: 'location_id', label: t('common.location'), options: locationOptions },
        { key: 'manager_id', label: t('common.manager'), options: managerOptions },
    ].filter((f) => f.options.length > 0);

    return (
        <ListPage title={t('nav.item.users')} breadcrumbs={[{ label: t('nav.item.users') }]} count={users.meta.total}
            actions={(
                <>
                    <ImportDialog area="users" label={t('users.import_label')} columns={importColumns} canImport={can('import') && can('users.create')} />
                    {can('users.create') && <Button asChild><Link href="/app/users/create"><Plus className="h-4 w-4" /> {t('users.new')}</Link></Button>}
                </>
            )}>
            <DataTable columns={columns()} rows={users.data} pagination={users.meta} baseUrl="/app/users"
                filters={filters}
                rowActions={hasRowMenu ? rowActions : undefined} rowLabel={rowLabel} embedded
                rowHref={(r) => `/app/users/${r.id}`}
                enableSelection={can('users.edit')}
                getRowId={(r) => r.id}
                renderBulkActions={(ids, clear) => can('users.edit') ? (
                    <Button size="sm" variant="outline" onClick={() => router.post('/app/users/bulk-enable-login', { ids }, { preserveScroll: true, onSuccess: clear, onError: (e) => notify.error(e.ids ?? t('users.enable_login_failed')) })}>
                        <KeyRound className="h-4 w-4" /> {t('users.enable_login', { count: ids.length })}
                    </Button>
                ) : null} />
        </ListPage>
    );
}

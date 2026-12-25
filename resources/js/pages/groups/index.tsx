import { Link, router, usePage } from '@inertiajs/react';
import { t } from '@/lib/i18n';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { ListPage } from '@/components/page/list-page';
import { Button, Callout, type RowMenuAction } from '@noix-dev/brix-react';
import { useConfirm } from '@/hooks/use-confirm';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';

type Row = { id: string; name: string; users_count: number; summary: string };

const columns = (): TableColumn<Row>[] => [
    { key: 'name', label: t('common.name'), sortable: true, cell: (r) => <span className="font-semibold">{r.name}</span> },
    { key: 'users_count', label: t('common.users'), sortable: true, cell: (r) => r.users_count },
    { key: 'summary', label: t('common.permissions'), cell: (r) => r.summary },
];

export default function GroupsIndex({ groups }: { groups: { data: Row[]; meta: PaginationMeta } }) {
    const ask = useConfirm();
    const remove = async (row: Row) => {
        if (await ask({ title: t('stock.delete_title', { name: row.name }), description: t('groups.delete_description'), confirmLabel: t('common.delete'), destructive: true })) router.delete(`/app/groups/${row.id}`);
    };

    const rowLabel = (row: Row): string => row.name;
    const rowActions = (row: Row): RowMenuAction[] => [
        { label: t('common.edit'), icon: Pencil, href: `/app/groups/${row.id}/edit` },
        { label: t('common.delete'), icon: Trash2, danger: true, handler: () => void remove(row) },
    ];
    // Deleting the last superuser group fails with a validation error under `group`.
    const deleteError = (usePage().props.errors as Record<string, string> | undefined)?.group;

    return (
        <ListPage title={t('nav.item.groups')} breadcrumbs={[{ label: t('nav.item.settings'), href: '/app/settings' }, { label: t('nav.item.groups') }]} count={groups.meta.total}
            actions={<Button asChild><Link href="/app/groups/create"><Plus className="h-4 w-4" /> {t('groups.new')}</Link></Button>}
            notice={deleteError ? <Callout tone="danger" role="alert">{deleteError}</Callout> : undefined}>
            <DataTable columns={columns()} rows={groups.data} pagination={groups.meta} baseUrl="/app/groups" rowHref={(r) => `/app/groups/${r.id}/edit`} getRowId={(r) => r.id}
                rowActions={rowActions} rowLabel={rowLabel} embedded />
        </ListPage>
    );
}

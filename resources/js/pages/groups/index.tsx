import { Link, router, usePage } from '@inertiajs/react';
import { t } from '@/lib/i18n';
import { Pencil, Trash2 } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Button, Callout } from '@noix-dev/brix-react';
import { useConfirm } from '@/hooks/use-confirm';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';

type Row = { id: string; name: string; users_count: number; summary: string };

const columns = (): TableColumn<Row>[] => [
    { key: 'name', label: t('common.name'), sortable: true, cell: (r) => r.name },
    { key: 'users_count', label: t('common.users'), sortable: true, cell: (r) => r.users_count },
    { key: 'summary', label: t('common.permissions'), cell: (r) => r.summary },
];

export default function GroupsIndex({ groups }: { groups: { data: Row[]; meta: PaginationMeta } }) {
    const ask = useConfirm();
    const remove = async (row: Row) => {
        if (await ask({ title: t('stock.delete_title', { name: row.name }), description: t('groups.delete_description'), confirmLabel: t('common.delete'), destructive: true })) router.delete(`/app/groups/${row.id}`);
    };

    const rowActions = (row: Row) => {
        const name = row.name;
        return (
            <div className="flex justify-end gap-1">
                <Button asChild variant="ghost" size="icon" aria-label={t('assets.edit_name', { name })} tooltip><Link href={`/app/groups/${row.id}/edit`}><Pencil className="h-4 w-4" /></Link></Button>
                <Button variant="ghost" size="icon" aria-label={t('assets.delete_name', { name })} tooltip onClick={() => void remove(row)}><Trash2 className="h-4 w-4" /></Button>
            </div>
        );
    };
    // Deleting the last superuser group fails with a validation error under `group`.
    const deleteError = (usePage().props.errors as Record<string, string> | undefined)?.group;

    return (
        <AppLayout title={t('nav.item.groups')} breadcrumbs={[{ label: t('nav.item.settings'), href: '/app/settings' }, { label: t('nav.item.groups') }]}
            actions={<Button asChild><Link href="/app/groups/create">{t('groups.new')}</Link></Button>}>
            {deleteError && <Callout tone="danger" role="alert" className="mb-4">{deleteError}</Callout>}
            <DataTable columns={columns()} rows={groups.data} pagination={groups.meta} baseUrl="/app/groups" rowHref={(r) => `/app/groups/${r.id}/edit`} getRowId={(r) => r.id} actions={rowActions} />
        </AppLayout>
    );
}

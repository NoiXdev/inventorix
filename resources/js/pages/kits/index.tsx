import { Link, router } from '@inertiajs/react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Button, type RowMenuAction } from '@noix-dev/brix-react';
import { ListPage } from '@/components/page/list-page';
import { useCan } from '@/hooks/use-can';
import { useConfirm } from '@/hooks/use-confirm';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';
import { t } from '@/lib/i18n';

interface Row { id: string; name: string; items_count: number }

const columns = (): TableColumn<Row>[] => [
    { key: 'name', label: t('common.name'), sortable: true, cell: (r) => <span className="font-semibold">{r.name}</span> },
    { key: 'items_count', label: t('kits.lines'), cell: (r) => r.items_count },
];

export default function KitsIndex({ kits }: { kits: { data: Row[]; meta: PaginationMeta } }) {
    const can = useCan();
    const ask = useConfirm();

    const remove = async (row: Row) => {
        if (await ask({ title: t('kits.delete_title', { name: row.name }), confirmLabel: t('common.delete'), destructive: true })) router.delete(`/app/kits/${row.id}`);
    };

    const rowLabel = (row: Row): string => row.name;

    const rowActions = (row: Row): RowMenuAction[] => [
        ...(can('kits.edit') ? [{ label: t('common.edit'), icon: Pencil, href: `/app/kits/${row.id}/edit` }] : []),
        ...(can('kits.delete') ? [{ label: t('common.delete'), icon: Trash2, danger: true, handler: () => void remove(row) }] : []),
    ];
    const hasRowMenu = can('kits.edit') || can('kits.delete');

    return (
        <ListPage title={t('nav.item.kits')} breadcrumbs={[{ label: t('nav.item.kits') }]} count={kits.meta.total}
            actions={can('kits.create') && <Button asChild><Link href="/app/kits/create"><Plus className="h-4 w-4" /> {t('kits.new')}</Link></Button>}>
            <DataTable columns={columns()} rows={kits.data} pagination={kits.meta} baseUrl="/app/kits"
                rowHref={(r) => `/app/kits/${r.id}`} getRowId={(r) => r.id}
                rowActions={hasRowMenu ? rowActions : undefined} rowLabel={rowLabel} embedded />
        </ListPage>
    );
}

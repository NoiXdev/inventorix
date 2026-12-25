import { Link, router } from '@inertiajs/react';
import { t } from '@/lib/i18n';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { ListPage } from '@/components/page/list-page';
import { Badge, Button, type RowMenuAction } from '@noix-dev/brix-react';
import { useConfirm } from '@/hooks/use-confirm';
import { useCan } from '@/hooks/use-can';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';

interface Row { id: string; name: string; fields_count: number; }

const columns = (): TableColumn<Row>[] => [
    { key: 'name', label: t('common.name'), sortable: true, cell: (r) => <span className="font-semibold">{r.name}</span> },
    { key: 'fields_count', label: t('fieldsets.fields'), sortable: true, cell: (row) => <Badge>{row.fields_count}</Badge> },
];

export default function CustomFieldsetsIndex({ customFieldsets }: { customFieldsets: { data: Row[]; meta: PaginationMeta } }) {
    const ask = useConfirm();
    const remove = async (row: Row) => {
        if (await ask({ title: t('stock.delete_title', { name: row.name }), confirmLabel: t('common.delete'), destructive: true })) router.delete(`/app/custom-fieldsets/${row.id}`);
    };

    const can = useCan();
    const rowLabel = (row: Row): string => row.name;
    const rowActions = (row: Row): RowMenuAction[] => [
        ...(can('customfields.edit') ? [{ label: t('common.edit'), icon: Pencil, href: `/app/custom-fieldsets/${row.id}/edit` }] : []),
        ...(can('customfields.delete') ? [{ label: t('common.delete'), icon: Trash2, danger: true, handler: () => void remove(row) }] : []),
    ];
    const hasRowMenu = can('customfields.edit') || can('customfields.delete');
    return (
        <ListPage title={t('nav.item.fieldsets')} breadcrumbs={[{ label: t('nav.item.fieldsets') }]} count={customFieldsets.meta.total}
            actions={can('customfields.create') && <Button asChild><Link href="/app/custom-fieldsets/create"><Plus className="h-4 w-4" /> {t('fieldsets.new')}</Link></Button>}>
            <DataTable columns={columns()} rows={customFieldsets.data} pagination={customFieldsets.meta} baseUrl="/app/custom-fieldsets"
                rowHref={can('customfields.edit') ? (r) => `/app/custom-fieldsets/${r.id}/edit` : undefined} getRowId={(r) => r.id}
                rowActions={hasRowMenu ? rowActions : undefined} rowLabel={rowLabel} embedded />
        </ListPage>
    );
}

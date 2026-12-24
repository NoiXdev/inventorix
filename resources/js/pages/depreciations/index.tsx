import { Link, router } from '@inertiajs/react';
import { t } from '@/lib/i18n';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { ListPage } from '@/components/page/list-page';
import { Badge, Button, type RowMenuAction } from '@noix-dev/brix-react';
import { useConfirm } from '@/hooks/use-confirm';
import { useCan } from '@/hooks/use-can';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';
import { monthOptions, type Depreciation } from './types';

type Row = Depreciation & { depreciation_type_label: string | null };

const columns = (): TableColumn<Row>[] => [
    { key: 'name', label: t('common.name'), sortable: true, cell: (r) => <span className="font-semibold">{r.name}</span> },
    { key: 'months', label: t('depreciations.months'), sortable: true, cell: (r) => r.months },
    {
        key: 'depreciation_min', label: t('depreciations.floor_value'),
        cell: (row) => (row.depreciation_type === 'percentage' ? `${row.depreciation_min} %` : row.depreciation_min),
    },
    { key: 'depreciation_type', label: t('depreciations.floor_value_type'), sortable: true, cell: (row) => <Badge>{row.depreciation_type_label}</Badge> },
    { key: 'rate_multiplier', label: t('depreciations.rate_multiplier'), cell: (r) => r.rate_multiplier },
    {
        key: 'fiscal_year_start_month', label: t('depreciations.fiscal_year_start'),
        cell: (row) => monthOptions()[row.fiscal_year_start_month - 1]?.label ?? '—',
    },
];

export default function DepreciationsIndex({ depreciations }: { depreciations: { data: Row[]; meta: PaginationMeta } }) {
    const ask = useConfirm();
    const remove = async (row: Row) => {
        if (await ask({ title: t('stock.delete_title', { name: row.name }), confirmLabel: t('common.delete'), destructive: true })) router.delete(`/app/depreciations/${row.id}`);
    };

    const can = useCan();
    const rowLabel = (row: Row): string => row.name;
    const rowActions = (row: Row): RowMenuAction[] => [
        ...(can('depreciations.edit') ? [{ label: t('common.edit'), icon: Pencil, href: `/app/depreciations/${row.id}/edit` }] : []),
        ...(can('depreciations.delete') ? [{ label: t('common.delete'), icon: Trash2, danger: true, handler: () => void remove(row) }] : []),
    ];
    const hasRowMenu = can('depreciations.edit') || can('depreciations.delete');
    return (
        <ListPage title={t('nav.item.depreciations')} breadcrumbs={[{ label: t('nav.item.depreciations') }]} count={depreciations.meta.total}
            actions={can('depreciations.create') && <Button asChild><Link href="/app/depreciations/create"><Plus className="h-4 w-4" /> {t('depreciations.new')}</Link></Button>}>
            <DataTable columns={columns()} rows={depreciations.data} pagination={depreciations.meta} baseUrl="/app/depreciations" rowHref={can('depreciations.edit') ? (r) => `/app/depreciations/${r.id}/edit` : undefined} getRowId={(r) => r.id} rowActions={hasRowMenu ? rowActions : undefined} rowLabel={rowLabel} embedded />
        </ListPage>
    );
}

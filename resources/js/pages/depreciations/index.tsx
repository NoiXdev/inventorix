import { Link, router } from '@inertiajs/react';
import { Pencil, Trash2 } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Badge, Button } from '@noix-dev/brix-react';
import { useConfirm } from '@/hooks/use-confirm';
import { Can } from '@/components/can';
import { useCan } from '@/hooks/use-can';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';
import { MONTH_OPTIONS, type Depreciation } from './types';

type Row = Depreciation & { depreciation_type_label: string | null };

const columns: TableColumn<Row>[] = [
    { key: 'name', label: 'Name', sortable: true, cell: (r) => r.name },
    { key: 'months', label: 'Months', sortable: true, cell: (r) => r.months },
    {
        key: 'depreciation_min', label: 'Floor value',
        cell: (row) => (row.depreciation_type === 'percentage' ? `${row.depreciation_min} %` : row.depreciation_min),
    },
    { key: 'depreciation_type', label: 'Floor value type', sortable: true, cell: (row) => <Badge>{row.depreciation_type_label}</Badge> },
    { key: 'rate_multiplier', label: 'Rate multiplier', cell: (r) => r.rate_multiplier },
    {
        key: 'fiscal_year_start_month', label: 'Fiscal year start',
        cell: (row) => MONTH_OPTIONS[row.fiscal_year_start_month - 1]?.label ?? '—',
    },
];

export default function DepreciationsIndex({ depreciations }: { depreciations: { data: Row[]; meta: PaginationMeta } }) {
    const ask = useConfirm();
    const remove = async (row: Row) => {
        if (await ask({ title: `Delete ${row.name}?`, confirmLabel: 'Delete', destructive: true })) router.delete(`/app/depreciations/${row.id}`);
    };

    const rowActions = (row: Row) => {
        const name = row.name;
        return (
            <div className="flex justify-end gap-1">
                <Can permission="depreciations.edit"><Button asChild variant="ghost" size="icon" aria-label={`Edit ${name}`} tooltip><Link href={`/app/depreciations/${row.id}/edit`}><Pencil className="h-4 w-4" /></Link></Button></Can>
                <Can permission="depreciations.delete"><Button variant="ghost" size="icon" aria-label={`Delete ${name}`} tooltip onClick={() => void remove(row)}><Trash2 className="h-4 w-4" /></Button></Can>
            </div>
        );
    };
    const can = useCan();
    return (
        <AppLayout title="Depreciations" breadcrumbs={[{ label: 'Depreciations' }]}
            actions={<Can permission="depreciations.create"><Button asChild><Link href="/app/depreciations/create">New depreciation</Link></Button></Can>}>
            <DataTable columns={columns} rows={depreciations.data} pagination={depreciations.meta} baseUrl="/app/depreciations" rowHref={can('depreciations.edit') ? (r) => `/app/depreciations/${r.id}/edit` : undefined} getRowId={(r) => r.id} actions={rowActions} />
        </AppLayout>
    );
}

import { Link, router } from '@inertiajs/react';
import { Pencil, Trash2 } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Can } from '@/components/can';
import { useCan } from '@/hooks/use-can';
import { Badge } from '@/components/ui/badge';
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
    { key: 'depreciation_type', label: 'Floor value type', sortable: true, cell: (row) => <Badge variant="secondary">{row.depreciation_type_label}</Badge> },
    { key: 'rate_multiplier', label: 'Rate multiplier', cell: (r) => r.rate_multiplier },
    {
        key: 'fiscal_year_start_month', label: 'Fiscal year start',
        cell: (row) => MONTH_OPTIONS[row.fiscal_year_start_month - 1]?.label ?? '—',
    },
];

const rowActions = (row: Row) => (
    <div className="flex justify-end gap-1">
        <Can permission="depreciations.edit"><Button asChild variant="ghost" size="icon"><Link href={`/app/depreciations/${row.id}/edit`}><Pencil className="h-4 w-4" /></Link></Button></Can>
        <Can permission="depreciations.delete"><Button variant="ghost" size="icon" onClick={() => { if (confirm(`Delete ${row.name}?`)) router.delete(`/app/depreciations/${row.id}`); }}><Trash2 className="h-4 w-4" /></Button></Can>
    </div>
);

export default function DepreciationsIndex({ depreciations }: { depreciations: { data: Row[]; meta: PaginationMeta } }) {
    const can = useCan();
    return (
        <AppLayout title="Depreciations" breadcrumbs={[{ label: 'Depreciations' }]}>
            <div className="mb-6 flex items-center justify-between">
                <h1 className="text-2xl font-semibold">Depreciations</h1>
                <Can permission="depreciations.create"><Button asChild><Link href="/app/depreciations/create">New depreciation</Link></Button></Can>
            </div>
            <DataTable columns={columns} rows={depreciations.data} pagination={depreciations.meta} baseUrl="/app/depreciations" rowHref={can('depreciations.edit') ? (r) => `/app/depreciations/${r.id}/edit` : undefined} getRowId={(r) => r.id} actions={rowActions} />
        </AppLayout>
    );
}

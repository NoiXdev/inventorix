import { Link, router } from '@inertiajs/react';
import { Check, Lock, Pencil, Trash2 } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Can } from '@/components/can';
import { useCan } from '@/hooks/use-can';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';
import { StatusBadge } from '@/components/assets/status-badge';

interface Row {
    id: string; name: string | null; type: string; type_label: string;
    show_in_nav: boolean; default_label: boolean; system: boolean; assets_count: number;
}

const flag = (on: boolean) => (on ? <Check className="h-4 w-4" aria-label="Yes" /> : <span className="text-muted-foreground">—</span>);

const columns: TableColumn<Row>[] = [
    {
        key: 'name', label: 'Name', sortable: true,
        cell: (row) => (
            <div className="flex items-center gap-2">
                <StatusBadge status={{ id: row.id, name: row.name, type: row.type }} />
                {row.system && <Lock className="h-3.5 w-3.5 text-muted-foreground" aria-label="Used by handovers" />}
            </div>
        ),
    },
    { key: 'type', label: 'Type', cell: (row) => row.type_label },
    { key: 'assets_count', label: 'Assets', sortable: true, cell: (row) => row.assets_count },
    { key: 'default_label', label: 'Default', cell: (row) => flag(row.default_label) },
    { key: 'show_in_nav', label: 'In navigation', cell: (row) => flag(row.show_in_nav) },
];

const rowActions = (row: Row) => (
    <div className="flex justify-end gap-1">
        <Can permission="statuslabels.edit"><Button asChild variant="ghost" size="icon"><Link href={`/app/status-labels/${row.id}/edit`}><Pencil className="h-4 w-4" /></Link></Button></Can>
        <Can permission="statuslabels.delete"><Button variant="ghost" size="icon" disabled={row.system}
            title={row.system ? 'Used by handovers; can be renamed but not deleted' : undefined}
            onClick={() => {
                const n = row.assets_count;
                const warning = n > 0 ? `\n\n${n} asset${n === 1 ? '' : 's'} will keep this status.` : '';
                if (confirm(`Delete ${row.name ?? 'this status'}?${warning}`)) router.delete(`/app/status-labels/${row.id}`);
            }}><Trash2 className="h-4 w-4" /></Button></Can>
    </div>
);

export default function StatusLabelsIndex({ labels }: { labels: { data: Row[]; meta: PaginationMeta } }) {
    const can = useCan();
    return (
        <AppLayout title="Status labels" breadcrumbs={[{ label: 'Status labels' }]}>
            <div className="mb-6 flex items-center justify-between">
                <h1 className="text-2xl font-semibold">Status labels</h1>
                <Can permission="statuslabels.create"><Button asChild><Link href="/app/status-labels/create">New status label</Link></Button></Can>
            </div>
            <DataTable columns={columns} rows={labels.data} pagination={labels.meta} baseUrl="/app/status-labels" rowHref={can('statuslabels.edit') ? (r) => `/app/status-labels/${r.id}/edit` : undefined} getRowId={(r) => r.id} actions={rowActions} />
        </AppLayout>
    );
}

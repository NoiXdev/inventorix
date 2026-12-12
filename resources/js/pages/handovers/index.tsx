import { Link } from '@inertiajs/react';
import { Eye, FileDown } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Can } from '@/components/can';
import { Badge } from '@/components/ui/badge';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';

interface Row {
    id: string; type: string; type_label: string | null; recipient_name: string;
    recipient_kind_label: string | null; assets_count: number; created_by_name: string | null;
    signed_at: string | null; pdf_ready: boolean; pdf_url: string | null;
}

const columns: TableColumn<Row>[] = [
    { key: 'signed_at', label: 'Signed at', sortable: true, cell: (row) => row.signed_at ?? '—' },
    { key: 'type', label: 'Type', sortable: true, cell: (row) => <Badge variant="secondary">{row.type_label ?? row.type}</Badge> },
    { key: 'recipient_name', label: 'Recipient', sortable: true,
      cell: (row) => <div><div>{row.recipient_name}</div><div className="text-xs text-muted-foreground">{row.recipient_kind_label}</div></div> },
    { key: 'assets_count', label: 'Assets', sortable: true, cell: (row) => <Badge variant="secondary">{row.assets_count}</Badge> },
    { key: 'created_by_name', label: 'Created by', cell: (row) => row.created_by_name ?? '—' },
];

const rowActions = (row: Row) => (
    <div className="flex justify-end gap-1">
        <Button asChild variant="ghost" size="icon"><Link href={`/app/handovers/${row.id}`}><Eye className="h-4 w-4" /></Link></Button>
        {row.pdf_ready && row.pdf_url && (
            <Button asChild variant="ghost" size="icon"><a href={row.pdf_url}><FileDown className="h-4 w-4" /></a></Button>
        )}
    </div>
);

export default function HandoversIndex({ handovers }: { handovers: { data: Row[]; meta: PaginationMeta } }) {
    return (
        <AppLayout title="Handovers" breadcrumbs={[{ label: 'Handovers' }]}>
            <div className="mb-6 flex items-center justify-between">
                <h1 className="text-2xl font-semibold">Handovers</h1>
                <Can permission="handovers.create"><Button asChild><Link href="/app/handovers/create">New handover</Link></Button></Can>
            </div>
            <DataTable columns={columns} rows={handovers.data} pagination={handovers.meta} baseUrl="/app/handovers"
                rowHref={(r) => `/app/handovers/${r.id}`} getRowId={(r) => r.id} actions={rowActions} />
        </AppLayout>
    );
}

import { Link } from '@inertiajs/react';
import { Eye, FileDown } from 'lucide-react';
import { Badge, Button } from '@noix-dev/brix-react';
import AppLayout from '@/layouts/app-layout';
import { Can } from '@/components/can';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';
import { t } from '@/lib/i18n';

interface Row {
    id: string; type: string; type_label: string | null; recipient_name: string;
    recipient_kind_label: string | null; assets_count: number; created_by_name: string | null;
    signed_at: string | null; pdf_ready: boolean; pdf_url: string | null;
}

const columns = (): TableColumn<Row>[] => [
    { key: 'signed_at', label: t('handover.page.signed_at'), sortable: true, cell: (row) => row.signed_at ?? '—' },
    { key: 'type', label: t('common.type'), sortable: true, cell: (row) => <Badge>{row.type_label ?? row.type}</Badge> },
    { key: 'recipient_name', label: t('common.recipient'), sortable: true,
      cell: (row) => <div><div>{row.recipient_name}</div><div className="text-xs text-muted-foreground">{row.recipient_kind_label}</div></div> },
    { key: 'assets_count', label: t('common.assets'), sortable: true, cell: (row) => <Badge>{row.assets_count}</Badge> },
    { key: 'created_by_name', label: t('handover.page.created_by'), cell: (row) => row.created_by_name ?? '—' },
];

const rowActions = (row: Row) => (
    <div className="flex justify-end gap-1">
        <Button asChild variant="ghost" size="icon" aria-label={t('handover.page.view_for', { name: row.recipient_name })} tooltip><Link href={`/app/handovers/${row.id}`}><Eye className="h-4 w-4" /></Link></Button>
        {row.pdf_ready && row.pdf_url && (
            <Button asChild variant="ghost" size="icon" aria-label={t('handover.page.download_for', { name: row.recipient_name })} tooltip><a href={row.pdf_url}><FileDown className="h-4 w-4" /></a></Button>
        )}
    </div>
);

export default function HandoversIndex({ handovers }: { handovers: { data: Row[]; meta: PaginationMeta } }) {
    return (
        <AppLayout title={t('nav.item.handovers')} breadcrumbs={[{ label: t('nav.item.handovers') }]}
            actions={<Can permission="handovers.create"><Button asChild><Link href="/app/handovers/create">{t('handover.action.new')}</Link></Button></Can>}>
            <DataTable columns={columns()} rows={handovers.data} pagination={handovers.meta} baseUrl="/app/handovers"
                rowHref={(r) => `/app/handovers/${r.id}`} getRowId={(r) => r.id} actions={rowActions} />
        </AppLayout>
    );
}

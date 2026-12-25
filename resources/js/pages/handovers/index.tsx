import { Link } from '@inertiajs/react';
import { FileDown, Plus } from 'lucide-react';
import { Badge, Button, type RowMenuAction } from '@noix-dev/brix-react';
import { ListPage } from '@/components/page/list-page';
import { useCan } from '@/hooks/use-can';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';
import { t } from '@/lib/i18n';

interface Row {
    id: string; type: string; type_label: string | null; recipient_name: string;
    recipient_kind_label: string | null; assets_count: number; created_by_name: string | null;
    signed_at: string | null; pdf_ready: boolean; pdf_url: string | null;
}

const columns = (): TableColumn<Row>[] => [
    { key: 'recipient_name', label: t('common.recipient'), sortable: true,
      cell: (row) => <div><div className="font-semibold">{row.recipient_name}</div><div className="text-xs text-muted-foreground">{row.recipient_kind_label}</div></div> },
    { key: 'type', label: t('common.type'), sortable: true, cell: (row) => <Badge>{row.type_label ?? row.type}</Badge> },
    { key: 'signed_at', label: t('handover.page.signed_at'), sortable: true, cell: (row) => row.signed_at ?? '—' },
    { key: 'assets_count', label: t('common.assets'), sortable: true, cell: (row) => <Badge>{row.assets_count}</Badge> },
    { key: 'created_by_name', label: t('handover.page.created_by'), cell: (row) => row.created_by_name ?? '—' },
];

/** `pdf_url` is an absolute signed URL, so it is a plain download link, not an Inertia visit. */
const rowActions = (row: Row): RowMenuAction[] => (
    row.pdf_ready && row.pdf_url ? [{ label: t('handover.page.download_pdf'), icon: FileDown, href: row.pdf_url, download: true }] : []
);

export default function HandoversIndex({ handovers }: { handovers: { data: Row[]; meta: PaginationMeta } }) {
    const can = useCan();

    return (
        <ListPage title={t('nav.item.handovers')} breadcrumbs={[{ label: t('nav.item.handovers') }]} count={handovers.meta.total}
            actions={can('handovers.create') ? <Button asChild><Link href="/app/handovers/create"><Plus className="h-4 w-4" /> {t('handover.action.new')}</Link></Button> : undefined}>
            <DataTable columns={columns()} rows={handovers.data} pagination={handovers.meta} baseUrl="/app/handovers"
                rowHref={(r) => `/app/handovers/${r.id}`} getRowId={(r) => r.id}
                rowActions={rowActions} rowLabel={(r) => r.recipient_name} embedded />
        </ListPage>
    );
}

import { Link, router } from '@inertiajs/react';
import { Copy, Send } from 'lucide-react';
import { notify } from '@/lib/notify';
import AppLayout from '@/layouts/app-layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';

interface Row {
    id: string; item_type: string; item_name: string; item_url: string | null;
    user_name: string | null; user_url: string | null; can_remind: boolean;
    /** Signed link for pending ones, to hand over in person. */
    link: string | null;
    status: 'pending' | 'accepted' | 'declined'; sent_at: string | null; answered_at: string | null; note: string | null;
}

const STATUS_BADGE: Record<Row['status'], { label: string; variant: 'secondary' | 'default' | 'destructive' }> = {
    pending: { label: 'Pending', variant: 'secondary' },
    accepted: { label: 'Accepted', variant: 'default' },
    declined: { label: 'Declined', variant: 'destructive' },
};
const TYPE_LABEL: Record<string, string> = { asset: 'Asset', accessory: 'Accessory', license: 'License', consumable: 'Consumable' };

const columns: TableColumn<Row>[] = [
    {
        key: 'item', label: 'Item',
        cell: (row) => (
            <span>
                <span className="text-xs text-muted-foreground">{TYPE_LABEL[row.item_type] ?? row.item_type}: </span>
                {row.item_url ? <Link href={row.item_url} className="hover:underline">{row.item_name}</Link> : row.item_name}
            </span>
        ),
    },
    { key: 'user', label: 'User', cell: (row) => row.user_url ? <Link href={row.user_url} className="hover:underline">{row.user_name}</Link> : (row.user_name ?? '—') },
    { key: 'status', label: 'Status', cell: (row) => <Badge variant={STATUS_BADGE[row.status].variant}>{STATUS_BADGE[row.status].label}</Badge> },
    { key: 'sent', label: 'Link sent', cell: (row) => row.sent_at ?? '—' },
    { key: 'answered', label: 'Answered', cell: (row) => row.answered_at ?? '—' },
    { key: 'note', label: 'Note', cell: (row) => <span className="line-clamp-1 max-w-64">{row.note ?? ''}</span> },
];

const rowActions = (row: Row) => (
    <div className="flex justify-end gap-1">
        {row.link && (
            <Button size="sm" variant="ghost" onClick={() => {
                void navigator.clipboard?.writeText(row.link!).then(
                    () => notify.success('Link copied. It is valid for 30 days.'),
                    () => notify.error('Could not copy the link.'),
                );
            }}>
                <Copy className="h-4 w-4" /> Copy link
            </Button>
        )}
        {row.can_remind && (
            <Button size="sm" variant="ghost" onClick={() => router.post(`/app/acceptances/${row.id}/remind`, {}, { preserveScroll: true })}>
                <Send className="h-4 w-4" /> Send again
            </Button>
        )}
    </div>
);

const STATUS_OPTIONS = [
    { value: 'pending', label: 'Pending' },
    { value: 'accepted', label: 'Accepted' },
    { value: 'declined', label: 'Declined' },
    { value: 'all', label: 'All' },
];

export default function AcceptancesIndex({ acceptances }: { acceptances: { data: Row[]; meta: PaginationMeta }; status: string }) {
    return (
        <AppLayout title="Acceptances" breadcrumbs={[{ label: 'Acceptances' }]}>
            <div className="mb-6">
                <h1 className="text-2xl font-semibold">Acceptances</h1>
                <p className="text-sm text-muted-foreground">Items from categories that require acceptance. Users answer through the link in their email, without logging in.</p>
            </div>
            <DataTable columns={columns} rows={acceptances.data} pagination={acceptances.meta} baseUrl="/app/acceptances"
                filters={[{ key: 'status', label: 'Status', options: STATUS_OPTIONS }]} getRowId={(r) => r.id} actions={rowActions} />
        </AppLayout>
    );
}

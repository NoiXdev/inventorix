import { Link, router } from '@inertiajs/react';
import { Copy, Send } from 'lucide-react';
import { notify } from '@/lib/notify';
import { t } from '@/lib/i18n';
import { ListPage } from '@/components/page/list-page';
import { Badge, type RowMenuAction, type StateTone } from '@noix-dev/brix-react';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';

interface Row {
    id: string; item_type: string; item_name: string; item_url: string | null;
    user_name: string | null; user_url: string | null; can_remind: boolean;
    /** Signed link for pending ones, to hand over in person. */
    link: string | null;
    status: 'pending' | 'accepted' | 'declined'; sent_at: string | null; answered_at: string | null; note: string | null;
}

const statusBadge = (status: Row['status']): { label: string; tone: StateTone } => ({
    pending: { label: t('acceptance.status.pending'), tone: 'warning' as const },
    accepted: { label: t('acceptance.status.accepted'), tone: 'success' as const },
    declined: { label: t('acceptance.status.declined'), tone: 'danger' as const },
})[status];

const typeLabel = (type: string): string => {
    switch (type) {
        case 'asset': return t('acceptance.type.asset');
        case 'accessory': return t('acceptance.type.accessory');
        case 'license': return t('acceptance.type.license');
        case 'consumable': return t('acceptance.type.consumable');
        default: return type;
    }
};

const columns = (): TableColumn<Row>[] => [
    {
        key: 'item', label: t('acceptance.index.item'),
        cell: (row) => (
            <span className="block">
                <span className="block font-semibold">
                    {row.item_url ? <Link href={row.item_url} className="hover:underline">{row.item_name}</Link> : row.item_name}
                </span>
                <span className="block text-xs text-muted-foreground">{typeLabel(row.item_type)}</span>
            </span>
        ),
    },
    { key: 'user', label: t('acceptance.index.user'), cell: (row) => row.user_url ? <Link href={row.user_url} className="hover:underline">{row.user_name}</Link> : (row.user_name ?? '—') },
    { key: 'status', label: t('acceptance.index.status'), cell: (row) => <Badge tone={statusBadge(row.status).tone} dot>{statusBadge(row.status).label}</Badge> },
    { key: 'sent', label: t('acceptance.index.sent'), cell: (row) => row.sent_at ?? '—' },
    { key: 'answered', label: t('acceptance.index.answered'), cell: (row) => row.answered_at ?? '—' },
    { key: 'note', label: t('acceptance.index.note'), cell: (row) => <span className="line-clamp-1 max-w-64">{row.note ?? ''}</span> },
];

const rowActions = (row: Row): RowMenuAction[] => [
    ...(row.link ? [{ label: t('acceptance.index.copy_link_action'), icon: Copy, handler: () => {
        void navigator.clipboard?.writeText(row.link!).then(
            () => notify.success(t('acceptance.index.link_copied')),
            () => notify.error(t('acceptance.index.copy_failed')),
        );
    } }] : []),
    ...(row.can_remind ? [{ label: t('acceptance.index.send_again_action'), icon: Send,
        handler: () => router.post(`/app/acceptances/${row.id}/remind`, {}, { preserveScroll: true }) }] : []),
];

const statusOptions = () => [
    { value: 'pending', label: t('acceptance.status.pending') },
    { value: 'accepted', label: t('acceptance.status.accepted') },
    { value: 'declined', label: t('acceptance.status.declined') },
    { value: 'all', label: t('acceptance.status.all') },
];

export default function AcceptancesIndex({ acceptances }: { acceptances: { data: Row[]; meta: PaginationMeta }; status: string }) {
    return (
        <ListPage title={t('acceptance.index.title')} breadcrumbs={[{ label: t('acceptance.index.title') }]} count={acceptances.meta.total}
            notice={<p className="text-muted-foreground text-[13px]">{t('acceptance.index.description')}</p>}>
            <DataTable columns={columns()} rows={acceptances.data} pagination={acceptances.meta} baseUrl="/app/acceptances"
                filters={[{ key: 'status', label: t('acceptance.index.status'), options: statusOptions() }]} getRowId={(r) => r.id}
                rowActions={rowActions} rowLabel={(r) => r.user_name ?? r.item_name} embedded />
        </ListPage>
    );
}

import { Link, router } from '@inertiajs/react';
import { t, tc } from '@/lib/i18n';
import { Check, Lock, Pencil, Plus, Trash2 } from 'lucide-react';
import { ListPage } from '@/components/page/list-page';
import { Button, type RowMenuAction } from '@noix-dev/brix-react';
import { useConfirm } from '@/hooks/use-confirm';
import { useCan } from '@/hooks/use-can';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';
import { StatusBadge } from '@/components/assets/status-badge';

interface Row {
    id: string; name: string | null; type: string; type_label: string;
    show_in_nav: boolean; default_label: boolean; system: boolean; assets_count: number;
}

const flag = (on: boolean) => (on ? <Check className="h-4 w-4" aria-label={t('common.yes')} /> : <span className="text-muted-foreground">—</span>);

const columns = (): TableColumn<Row>[] => [
    {
        key: 'name', label: t('common.name'), sortable: true,
        cell: (row) => (
            <div className="flex items-center gap-2">
                <span className="font-semibold"><StatusBadge status={{ id: row.id, name: row.name, type: row.type }} /></span>
                {row.system && <Lock className="h-3.5 w-3.5 text-muted-foreground" aria-label={t('status_labels.used_by_handovers')} />}
            </div>
        ),
    },
    { key: 'type', label: t('common.type'), cell: (row) => row.type_label },
    { key: 'assets_count', label: t('common.assets'), sortable: true, cell: (row) => row.assets_count },
    { key: 'default_label', label: t('status_labels.default'), cell: (row) => flag(row.default_label) },
    { key: 'show_in_nav', label: t('status_labels.in_navigation'), cell: (row) => flag(row.show_in_nav) },
];

export default function StatusLabelsIndex({ labels }: { labels: { data: Row[]; meta: PaginationMeta } }) {
    const ask = useConfirm();
    const remove = async (row: Row) => {
        const n = row.assets_count;
        const description = n > 0 ? tc('status_labels.assets_keep', n) : undefined;
        if (await ask({ title: row.name ? t('stock.delete_title', { name: row.name }) : t('status_labels.delete_this'), description, confirmLabel: t('common.delete'), destructive: true })) router.delete(`/app/status-labels/${row.id}`);
    };

    const can = useCan();
    const rowLabel = (row: Row): string => row.name ?? t('status_labels.item_fallback');
    const rowActions = (row: Row): RowMenuAction[] => [
        ...(can('statuslabels.edit') ? [{ label: t('common.edit'), icon: Pencil, href: `/app/status-labels/${row.id}/edit` }] : []),
        ...(can('statuslabels.delete')
            ? [{ label: t('common.delete'), icon: Trash2, danger: true, handler: () => void remove(row), ...(row.system ? { disabled: true, hint: t('status_labels.delete_blocked') } : {}) }]
            : []),
    ];
    const hasRowMenu = can('statuslabels.edit') || can('statuslabels.delete');
    return (
        <ListPage title={t('nav.item.status_labels')} breadcrumbs={[{ label: t('nav.item.status_labels') }]} count={labels.meta.total}
            actions={can('statuslabels.create') && <Button asChild><Link href="/app/status-labels/create"><Plus className="h-4 w-4" /> {t('status_labels.new')}</Link></Button>}>
            <DataTable columns={columns()} rows={labels.data} pagination={labels.meta} baseUrl="/app/status-labels"
                rowHref={can('statuslabels.edit') ? (r) => `/app/status-labels/${r.id}/edit` : undefined} getRowId={(r) => r.id}
                rowActions={hasRowMenu ? rowActions : undefined} rowLabel={rowLabel} embedded />
        </ListPage>
    );
}

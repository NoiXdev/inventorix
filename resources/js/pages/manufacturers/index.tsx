import { Link, router } from '@inertiajs/react';
import { t } from '@/lib/i18n';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { ListPage } from '@/components/page/list-page';
import { Badge, Button, type RowMenuAction } from '@noix-dev/brix-react';
import { useConfirm } from '@/hooks/use-confirm';
import { useCan } from '@/hooks/use-can';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';

interface Row { id: string; name: string; image_url: string | null; models_count: number; assets_count: number; }

const columns = (): TableColumn<Row>[] => [
    {
        key: 'name',
        label: t('common.name'), sortable: true,
        cell: (row) => (
            <div className="flex items-center gap-2">
                {row.image_url
                    ? <img src={row.image_url} alt="" className="h-6 w-6 rounded border object-contain" />
                    : <span className="h-6 w-6 rounded border bg-muted" aria-hidden="true" />}
                <span className="font-semibold">{row.name}</span>
            </div>
        ),
    },
    { key: 'models_count', label: t('manufacturers.models'), sortable: true, cell: (row) => <Badge>{row.models_count}</Badge> },
    { key: 'assets_count', label: t('common.assets'), cell: (row) => <Badge>{row.assets_count}</Badge> },
];

export default function ManufacturersIndex({ manufacturers }: { manufacturers: { data: Row[]; meta: PaginationMeta } }) {
    const ask = useConfirm();
    const remove = async (row: Row) => {
        if (await ask({ title: t('stock.delete_title', { name: row.name }), confirmLabel: t('common.delete'), destructive: true })) router.delete(`/app/manufacturers/${row.id}`);
    };

    const can = useCan();
    const rowLabel = (row: Row): string => row.name;
    const rowActions = (row: Row): RowMenuAction[] => [
        ...(can('manufacturers.edit') ? [{ label: t('common.edit'), icon: Pencil, href: `/app/manufacturers/${row.id}/edit` }] : []),
        ...(can('manufacturers.delete') ? [{ label: t('common.delete'), icon: Trash2, danger: true, handler: () => void remove(row) }] : []),
    ];
    const hasRowMenu = can('manufacturers.edit') || can('manufacturers.delete');
    return (
        <ListPage title={t('nav.item.manufacturers')} breadcrumbs={[{ label: t('nav.item.manufacturers') }]} count={manufacturers.meta.total}
            actions={can('manufacturers.create') && <Button asChild><Link href="/app/manufacturers/create"><Plus className="h-4 w-4" /> {t('manufacturers.new')}</Link></Button>}>
            <DataTable
                columns={columns()}
                rows={manufacturers.data}
                pagination={manufacturers.meta}
                baseUrl="/app/manufacturers"
                rowHref={can('manufacturers.edit') ? (r) => `/app/manufacturers/${r.id}/edit` : undefined} getRowId={(r) => r.id} rowActions={hasRowMenu ? rowActions : undefined} rowLabel={rowLabel} embedded
            />
        </ListPage>
    );
}

import { Link, router } from '@inertiajs/react';
import { t } from '@/lib/i18n';
import { isFilled } from '@/lib/text';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { ListPage } from '@/components/page/list-page';
import { Badge, Button, type RowMenuAction } from '@noix-dev/brix-react';
import { useConfirm } from '@/hooks/use-confirm';
import { useCan } from '@/hooks/use-can';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';

interface Row {
    id: string; name: string; model_number: string | null; image_url: string | null;
    manufacturer_id: string; manufacturer_name: string | null; category_name: string | null; assets_count: number;
}
type Option = { value: string; label: string };

const columns = (): TableColumn<Row>[] => [
    {
        key: 'asset_models.name', label: t('common.name'), sortable: true,
        cell: (row) => (
            <div className="flex items-center gap-2">
                {row.image_url
                    ? <img src={row.image_url} alt="" className="h-6 w-6 rounded border object-contain" />
                    : <span className="h-6 w-6 rounded border bg-muted" aria-hidden="true" />}
                <span className="min-w-0">
                    <span className="block font-semibold">{row.name}</span>
                    {[row.model_number, row.manufacturer_name].some(isFilled) && (
                        <span className="text-muted-foreground block text-xs">{[row.model_number, row.manufacturer_name].filter(isFilled).join(' · ')}</span>
                    )}
                </span>
            </div>
        ),
    },
    { key: 'asset_models.model_number', label: t('stock.model_number'), sortable: true,
      cell: (row) => row.model_number ?? '—' },
    { key: 'manufacturer_name', label: t('common.manufacturer'), sortable: true,
      cell: (row) => row.manufacturer_name ?? '—' },
    { key: 'category_name', label: t('common.category'), sortable: true,
      cell: (row) => row.category_name ?? '—' },
    { key: 'assets_count', label: t('common.assets'), sortable: true,
      cell: (row) => <Badge>{row.assets_count}</Badge> },
];

interface Props { assetModels: { data: Row[]; meta: PaginationMeta }; manufacturerOptions: Option[]; categoryOptions: Option[]; }

export default function AssetModelsIndex({ assetModels, manufacturerOptions, categoryOptions }: Props) {
    const ask = useConfirm();
    const remove = async (row: Row) => {
        if (await ask({ title: t('stock.delete_title', { name: row.name }), confirmLabel: t('common.delete'), destructive: true })) router.delete(`/app/asset-models/${row.id}`);
    };

    const can = useCan();
    const rowLabel = (row: Row): string => row.name;
    const rowActions = (row: Row): RowMenuAction[] => [
        ...(can('models.edit') ? [{ label: t('common.edit'), icon: Pencil, href: `/app/asset-models/${row.id}/edit` }] : []),
        ...(can('models.delete') ? [{ label: t('common.delete'), icon: Trash2, danger: true, handler: () => void remove(row) }] : []),
    ];
    const hasRowMenu = can('models.edit') || can('models.delete');
    return (
        <ListPage title={t('nav.item.asset_models')} breadcrumbs={[{ label: t('nav.item.asset_models') }]} count={assetModels.meta.total}
            actions={can('models.create') && <Button asChild><Link href="/app/asset-models/create"><Plus className="h-4 w-4" /> {t('asset_models.new')}</Link></Button>}>
            <DataTable
                columns={columns()}
                rows={assetModels.data}
                pagination={assetModels.meta}
                baseUrl="/app/asset-models"
                rowHref={can('models.edit') ? (r) => `/app/asset-models/${r.id}/edit` : undefined}
                filters={[
                    { key: 'manufacturer_id', label: t('common.manufacturer'), options: manufacturerOptions },
                    { key: 'category_id', label: t('common.category'), options: categoryOptions },
                ]} getRowId={(r) => r.id} rowActions={hasRowMenu ? rowActions : undefined} rowLabel={rowLabel} embedded
            />
        </ListPage>
    );
}

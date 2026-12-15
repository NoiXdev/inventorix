import { Link, router } from '@inertiajs/react';
import { t } from '@/lib/i18n';
import { Pencil, Trash2 } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Badge, Button } from '@noix-dev/brix-react';
import { useConfirm } from '@/hooks/use-confirm';
import { Can } from '@/components/can';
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
                <span>{row.name}</span>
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

    const rowActions = (row: Row) => {
        const name = row.name;
        return (
            <div className="flex justify-end gap-1">
                <Can permission="models.edit"><Button asChild variant="ghost" size="icon" aria-label={t('assets.edit_name', { name })} tooltip><Link href={`/app/asset-models/${row.id}/edit`}><Pencil className="h-4 w-4" /></Link></Button></Can>
                <Can permission="models.delete"><Button variant="ghost" size="icon" aria-label={t('assets.delete_name', { name })} tooltip onClick={() => void remove(row)}><Trash2 className="h-4 w-4" /></Button></Can>
            </div>
        );
    };
    const can = useCan();
    return (
        <AppLayout title={t('nav.item.asset_models')} breadcrumbs={[{ label: t('nav.item.asset_models') }]}
            actions={<Can permission="models.create"><Button asChild><Link href="/app/asset-models/create">{t('asset_models.new')}</Link></Button></Can>}>
            <DataTable
                columns={columns()}
                rows={assetModels.data}
                pagination={assetModels.meta}
                baseUrl="/app/asset-models"
                rowHref={can('models.edit') ? (r) => `/app/asset-models/${r.id}/edit` : undefined}
                filters={[
                    { key: 'manufacturer_id', label: t('common.manufacturer'), options: manufacturerOptions },
                    { key: 'category_id', label: t('common.category'), options: categoryOptions },
                ]} getRowId={(r) => r.id} actions={rowActions}
            />
        </AppLayout>
    );
}

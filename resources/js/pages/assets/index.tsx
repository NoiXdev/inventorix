import { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import { Eye, LogIn, LogOut, Pencil, PencilLine, QrCode, Trash2 } from 'lucide-react';
import { Badge, Button } from '@noix-dev/brix-react';
import AppLayout from '@/layouts/app-layout';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';
import { StatusBadge, type AssetStatus } from '@/components/assets/status-badge';
import { ImportDialog, type ImportColumn } from '@/components/import/import-dialog';
import { useCan } from '@/hooks/use-can';
import { useConfirm } from '@/hooks/use-confirm';
import { QrPrintModal } from '@/components/qr-print/qr-print-modal';
import type { LabelItem } from '@/plugins/qr-print/types';
import { t } from '@/lib/i18n';

interface Row {
    id: string; name: string | null; asset_tag: string | null; status: AssetStatus | null;
    category_name: string | null; manufacturer_name: string | null; model_name: string | null;
    assignee_name: string | null; serial: string | null; purchase_cost: string | null; archived: boolean;
    created_at: string | null; maintenances_count?: number;
    custom: Record<string, string | null>;
}
type Option = { value: string; label: string };

const itemFor = (r: Row): LabelItem => ({
    uuid: r.id,
    ...(r.model_name
        ? {
              metadata: {
                  modelName: r.model_name,
                  ...(r.serial ? { serial: r.serial } : {}),
                  ...(r.manufacturer_name ? { manufacturer: r.manufacturer_name } : {}),
                  ...(r.created_at ? { createdAt: r.created_at } : {}),
              },
          }
        : {}),
});

interface Props {
    assets: { data: Row[]; meta: PaginationMeta };
    statusOptions: Option[]; categoryOptions: Option[]; manufacturerOptions: Option[]; locationOptions: Option[];
    /** Due / overdue audits and check-ins. */
    dueOptions?: Option[];
    /** Custom fields flagged show_in_listview. */
    customColumns?: { key: string; label: string }[];
    /** Columns for the import dialog; empty when the user may not import. */
    importColumns?: ImportColumn[];
}

export default function AssetsIndex({ assets, statusOptions, categoryOptions, manufacturerOptions, locationOptions, dueOptions = [], customColumns = [], importColumns = [] }: Props) {
    const [printItems, setPrintItems] = useState<LabelItem[] | null>(null);
    const can = useCan();
    const ask = useConfirm();
    const showMaintenances = can('maintenances.view');

    const columns: TableColumn<Row>[] = [
        {
            key: 'assets.name', label: t('common.name'), sortable: true,
            cell: (row) => (
                <span className="flex items-center gap-2">
                    {row.name ?? '—'}
                    {row.archived && <Badge>{t('assets.archived')}</Badge>}
                </span>
            ),
        },
        { key: 'assets.asset_tag', label: t('assets.field.asset_tag'), sortable: true, cell: (row) => row.asset_tag ?? '—' },
        { key: 'status_name', label: t('common.status'), sortable: true, cell: (row) => <StatusBadge status={row.status} /> },
        { key: 'category_name', label: t('common.category'), sortable: true, cell: (row) => row.category_name ?? '—' },
        { key: 'manufacturer_name', label: t('assets.field.manufacturer'), sortable: true, cell: (row) => row.manufacturer_name ?? '—' },
        { key: 'model_name', label: t('common.model'), sortable: true, cell: (row) => row.model_name ?? '—' },
        { key: 'assignee_name', label: t('assets.field.assigned_to'), sortable: true, cell: (row) => row.assignee_name ?? '—' },
        { key: 'assets.serial', label: t('common.serial'), sortable: true, cell: (row) => row.serial ?? '—' },
        { key: 'assets.purchase_cost', label: t('assets.field.purchase_cost'), sortable: true, cell: (row) => row.purchase_cost ?? '—' },
        ...(showMaintenances ? [{ key: 'maintenances_count', label: t('nav.item.maintenances'), sortable: true, cell: (row: Row) => <Badge>{row.maintenances_count ?? 0}</Badge> }] : []),
        ...customColumns.map((c): TableColumn<Row> => ({
            key: `assets.${c.key}`, label: c.label, sortable: true,
            cell: (row) => row.custom?.[c.key] ?? '—',
        })),
    ];

    const remove = async (row: Row) => {
        if (await ask({ title: t('assets.delete_title'), confirmLabel: t('common.delete'), destructive: true })) router.delete(`/app/assets/${row.id}`);
    };

    const rowActions = (row: Row) => {
        const name = row.name ?? row.asset_tag ?? t('assets.item_fallback');
        return (
            <div className="flex justify-end gap-1">
                <Button variant="ghost" size="icon" onClick={() => setPrintItems([itemFor(row)])} aria-label={t('assets.print_qr_for', { name })} tooltip><QrCode className="h-4 w-4" /></Button>
                <Button asChild variant="ghost" size="icon" aria-label={t('assets.view_name', { name })} tooltip><Link href={`/app/assets/${row.id}`}><Eye className="h-4 w-4" /></Link></Button>
                {can('assets.edit') && <Button asChild variant="ghost" size="icon" aria-label={t('assets.edit_name', { name })} tooltip><Link href={`/app/assets/${row.id}/edit`}><Pencil className="h-4 w-4" /></Link></Button>}
                {can('assets.delete') && <Button variant="ghost" size="icon" onClick={() => void remove(row)} aria-label={t('assets.delete_name', { name })} tooltip><Trash2 className="h-4 w-4" /></Button>}
            </div>
        );
    };

    return (
        <AppLayout title={t('nav.item.assets')} breadcrumbs={[{ label: t('nav.item.assets') }]} actions={(
            <>
                {can('assets.view') && (
                    <Button variant="outline" asChild>
                        <a href={`/app/assets/export${typeof window !== 'undefined' ? window.location.search : ''}`}>{t('assets.export')}</a>
                    </Button>
                )}
                <ImportDialog area="assets" label={t('assets.import_label')} columns={importColumns} canImport={can('import') && can('assets.create')} />
                {can('assets.checkout') && (
                    <Button variant="outline" asChild>
                        <Link href="/app/assets/bulk-checkout"><LogOut className="h-4 w-4" /> {t('assets.bulk_checkout')}</Link>
                    </Button>
                )}
                {can('assets.checkin') && (
                    <Button variant="outline" asChild>
                        <Link href="/app/assets/bulk-checkin"><LogIn className="h-4 w-4" /> {t('assets.bulk_checkin')}</Link>
                    </Button>
                )}
                {can('assets.edit') && (
                    <Button variant="outline" asChild>
                        <Link href="/app/assets/bulk-edit"><PencilLine className="h-4 w-4" /> {t('assets.bulk_edit')}</Link>
                    </Button>
                )}
                {can('assets.create') && <Button asChild><Link href="/app/assets/create">{t('assets.new')}</Link></Button>}
            </>
        )}>
            <DataTable
                columns={columns}
                rows={assets.data}
                pagination={assets.meta}
                baseUrl="/app/assets"
                rowHref={(r) => `/app/assets/${r.id}`}
                actions={rowActions}
                filters={[
                    { key: 'status_id', label: t('common.status'), options: statusOptions },
                    { key: 'category_id', label: t('common.category'), options: categoryOptions },
                    { key: 'manufacturer_id', label: t('assets.field.manufacturer'), options: manufacturerOptions },
                    { key: 'location_id', label: t('common.location'), options: locationOptions },
                    { key: 'due', label: t('assets.field.due'), options: dueOptions },
                    { key: 'archived', label: t('assets.archived'), options: [{ value: '0', label: t('assets.active') }, { value: '1', label: t('assets.archived') }] },
                ]}
                enableSelection
                getRowId={(r) => r.id}
                renderBulkActions={(ids, clear) => (
                    <>
                        {can('assets.checkout') && (
                            <Button size="sm" variant="outline" onClick={() => router.get('/app/assets/bulk-checkout', { ids: ids.join(',') })}>
                                <LogOut className="h-4 w-4" /> {t('assets.bulk_n_checkout', { count: ids.length })}
                            </Button>
                        )}
                        {can('assets.checkin') && (
                            <Button size="sm" variant="outline" onClick={() => router.get('/app/assets/bulk-checkin', { ids: ids.join(',') })}>
                                <LogIn className="h-4 w-4" /> {t('assets.bulk_n_checkin', { count: ids.length })}
                            </Button>
                        )}
                        {can('assets.edit') && (
                            <Button size="sm" variant="outline" onClick={() => router.get('/app/assets/bulk-edit', { ids: ids.join(',') })}>
                                <PencilLine className="h-4 w-4" /> {t('assets.bulk_n_edit', { count: ids.length })}
                            </Button>
                        )}
                        <Button size="sm" onClick={() => { setPrintItems(assets.data.filter((r) => ids.includes(r.id)).map(itemFor)); clear(); }}>
                            <QrCode className="h-4 w-4" /> {t('assets.bulk_n_print', { count: ids.length })}
                        </Button>
                    </>
                )}
            />
            <QrPrintModal open={!!printItems} items={printItems ?? []} onClose={() => setPrintItems(null)} />
        </AppLayout>
    );
}

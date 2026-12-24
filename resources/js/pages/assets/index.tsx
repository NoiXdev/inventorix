import { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import { ChevronDown, LogIn, LogOut, Pencil, PencilLine, Plus, QrCode, Trash2 } from 'lucide-react';
import { Badge, Button, MenuContent, MenuItem, MenuRoot, MenuTrigger, type RowMenuAction } from '@noix-dev/brix-react';
import { ListPage } from '@/components/page/list-page';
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

/** True for a string with more than blanks in it. */
const filled = (value: string | null | undefined): value is string => !!value && value.trim() !== '';

/** The row's name for assistive technology: name, model name, asset tag, else the generic word. */
const labelOf = (r: Row): string =>
    [r.name, r.model_name, r.asset_tag].find(filled)?.trim() ?? t('common.asset');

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
        { key: 'assets.asset_tag', label: t('assets.field.asset_tag'), sortable: true, cell: (row) => row.asset_tag ?? '—' },
        {
            key: 'assets.name', label: t('common.name'), sortable: true,
            cell: (row) => {
                const sub = [row.manufacturer_name, row.serial].filter(filled).join(' · ');
                return (
                    <span className="flex items-center gap-2">
                        <span className="min-w-0">
                            <span className="block font-semibold">{filled(row.name) ? row.name : (filled(row.model_name) ? row.model_name : '—')}</span>
                            {sub && <span className="text-muted-foreground block text-xs">{sub}</span>}
                        </span>
                        {row.archived && <Badge>{t('assets.archived')}</Badge>}
                    </span>
                );
            },
        },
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

    const rowActions = (row: Row): RowMenuAction[] => [
        { label: t('assets.print_qr'), icon: QrCode, handler: () => setPrintItems([itemFor(row)]) },
        ...(can('assets.edit') ? [{ label: t('common.edit'), icon: Pencil, href: `/app/assets/${row.id}/edit` }] : []),
        ...(can('assets.delete') ? [{ label: t('common.delete'), icon: Trash2, danger: true, handler: () => void remove(row) }] : []),
    ];

    const bulkPages = [
        ...(can('assets.checkout') ? [{ href: '/app/assets/bulk-checkout', icon: LogOut, label: t('assets.bulk_checkout') }] : []),
        ...(can('assets.checkin') ? [{ href: '/app/assets/bulk-checkin', icon: LogIn, label: t('assets.bulk_checkin') }] : []),
        ...(can('assets.edit') ? [{ href: '/app/assets/bulk-edit', icon: PencilLine, label: t('assets.bulk_edit') }] : []),
    ];

    return (
        <ListPage title={t('nav.item.assets')} breadcrumbs={[{ label: t('nav.item.assets') }]} count={assets.meta.total} actions={(
            <>
                {can('assets.view') && (
                    <Button variant="outline" asChild>
                        <a href={`/app/assets/export${typeof window !== 'undefined' ? window.location.search : ''}`}>{t('assets.export')}</a>
                    </Button>
                )}
                <ImportDialog area="assets" label={t('assets.import_label')} columns={importColumns} canImport={can('import') && can('assets.create')} />
                {bulkPages.length > 0 && (
                    <MenuRoot>
                        <MenuTrigger asChild>
                            <Button variant="outline">{t('assets.bulk_actions')} <ChevronDown className="h-4 w-4" /></Button>
                        </MenuTrigger>
                        <MenuContent align="end">
                            {bulkPages.map((p) => (
                                <MenuItem key={p.href} asChild>
                                    <Link href={p.href}><p.icon className="h-4 w-4" /> {p.label}</Link>
                                </MenuItem>
                            ))}
                        </MenuContent>
                    </MenuRoot>
                )}
                {can('assets.create') && <Button asChild><Link href="/app/assets/create"><Plus className="h-4 w-4" /> {t('assets.new')}</Link></Button>}
            </>
        )}>
            <DataTable
                columns={columns}
                rows={assets.data}
                pagination={assets.meta}
                baseUrl="/app/assets"
                rowHref={(r) => `/app/assets/${r.id}`}
                rowActions={rowActions}
                rowLabel={labelOf}
                embedded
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
        </ListPage>
    );
}

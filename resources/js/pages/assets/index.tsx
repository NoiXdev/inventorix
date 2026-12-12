import { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import { Eye, LogIn, LogOut, Pencil, PencilLine, QrCode, Trash2 } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';
import { StatusBadge, type AssetStatus } from '@/components/assets/status-badge';
import { AssetImportDialog } from '@/components/assets/asset-import-dialog';
import { Card, CardContent } from '@/components/ui/card';
import { useCan } from '@/hooks/use-can';
import { QrPrintModal } from '@/components/qr-print/qr-print-modal';
import type { LabelItem } from '@/plugins/qr-print/types';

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
    importResult?: { imported: number; failed: { row: number; message: string }[] } | null;
}

export default function AssetsIndex({ assets, statusOptions, categoryOptions, manufacturerOptions, locationOptions, dueOptions = [], customColumns = [], importResult }: Props) {
    const [printItems, setPrintItems] = useState<LabelItem[] | null>(null);
    const can = useCan();
    const showMaintenances = can('maintenances.view');

    const columns: TableColumn<Row>[] = [
        {
            key: 'assets.name', label: 'Name', sortable: true,
            cell: (row) => (
                <span className="flex items-center gap-2">
                    {row.name ?? '—'}
                    {row.archived && <Badge variant="outline">Archived</Badge>}
                </span>
            ),
        },
        { key: 'assets.asset_tag', label: 'Asset tag', sortable: true, cell: (row) => row.asset_tag ?? '—' },
        { key: 'status_name', label: 'Status', sortable: true, cell: (row) => <StatusBadge status={row.status} /> },
        { key: 'category_name', label: 'Category', sortable: true, cell: (row) => row.category_name ?? '—' },
        { key: 'manufacturer_name', label: 'Manufacturer', sortable: true, cell: (row) => row.manufacturer_name ?? '—' },
        { key: 'model_name', label: 'Model', sortable: true, cell: (row) => row.model_name ?? '—' },
        { key: 'assignee_name', label: 'Assigned to', sortable: true, cell: (row) => row.assignee_name ?? '—' },
        { key: 'assets.serial', label: 'Serial', sortable: true, cell: (row) => row.serial ?? '—' },
        { key: 'assets.purchase_cost', label: 'Purchase cost', sortable: true, cell: (row) => row.purchase_cost ?? '—' },
        ...(showMaintenances ? [{ key: 'maintenances_count', label: 'Maintenances', sortable: true, cell: (row: Row) => <Badge variant="secondary">{row.maintenances_count ?? 0}</Badge> }] : []),
        ...customColumns.map((c): TableColumn<Row> => ({
            key: `assets.${c.key}`, label: c.label, sortable: true,
            cell: (row) => row.custom?.[c.key] ?? '—',
        })),
    ];

    const rowActions = (row: Row) => (
        <div className="flex justify-end gap-1">
            <Button variant="ghost" size="icon" onClick={() => setPrintItems([itemFor(row)])} aria-label="Print QR"><QrCode className="h-4 w-4" /></Button>
            <Button asChild variant="ghost" size="icon"><Link href={`/app/assets/${row.id}`}><Eye className="h-4 w-4" /></Link></Button>
            {can('assets.edit') && <Button asChild variant="ghost" size="icon"><Link href={`/app/assets/${row.id}/edit`}><Pencil className="h-4 w-4" /></Link></Button>}
            {can('assets.delete') && <Button variant="ghost" size="icon" onClick={() => { if (confirm('Delete this asset?')) router.delete(`/app/assets/${row.id}`); }}><Trash2 className="h-4 w-4" /></Button>}
        </div>
    );

    return (
        <AppLayout title="Assets" breadcrumbs={[{ label: 'Assets' }]}>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-2xl font-semibold">Assets</h1>
                <div className="flex flex-wrap justify-end gap-2">
                    {can('assets.view') && (
                        <Button variant="outline" asChild>
                            <a href={`/app/assets/export${typeof window !== 'undefined' ? window.location.search : ''}`}>Export</a>
                        </Button>
                    )}
                    {can('import') && can('assets.create') && <AssetImportDialog />}
                    {can('assets.checkout') && (
                        <Button variant="outline" asChild>
                            <Link href="/app/assets/bulk-checkout"><LogOut className="h-4 w-4" /> Bulk checkout</Link>
                        </Button>
                    )}
                    {can('assets.checkin') && (
                        <Button variant="outline" asChild>
                            <Link href="/app/assets/bulk-checkin"><LogIn className="h-4 w-4" /> Bulk check-in</Link>
                        </Button>
                    )}
                    {can('assets.edit') && (
                        <Button variant="outline" asChild>
                            <Link href="/app/assets/bulk-edit"><PencilLine className="h-4 w-4" /> Bulk edit</Link>
                        </Button>
                    )}
                    {can('assets.create') && <Button asChild><Link href="/app/assets/create">New asset</Link></Button>}
                </div>
            </div>
            {importResult && (
                <Card className="mb-4">
                    <CardContent className="py-4 text-sm">
                        <div className="font-medium">Imported {importResult.imported}{importResult.failed.length ? `, ${importResult.failed.length} failed` : ''}.</div>
                        {importResult.failed.length > 0 && (
                            <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto text-muted-foreground">
                                {importResult.failed.map((f) => <li key={f.row}>Row {f.row}: {f.message}</li>)}
                            </ul>
                        )}
                    </CardContent>
                </Card>
            )}
            <DataTable
                columns={columns}
                rows={assets.data}
                pagination={assets.meta}
                baseUrl="/app/assets"
                rowHref={(r) => `/app/assets/${r.id}`}
                actions={rowActions}
                filters={[
                    { key: 'status_id', label: 'Status', options: statusOptions },
                    { key: 'category_id', label: 'Category', options: categoryOptions },
                    { key: 'manufacturer_id', label: 'Manufacturer', options: manufacturerOptions },
                    { key: 'location_id', label: 'Location', options: locationOptions },
                    { key: 'due', label: 'Due', options: dueOptions },
                    { key: 'archived', label: 'Archived', options: [{ value: '0', label: 'Active' }, { value: '1', label: 'Archived' }] },
                ]}
                enableSelection
                getRowId={(r) => r.id}
                renderBulkActions={(ids, clear) => (
                    <>
                        {can('assets.checkout') && (
                            <Button size="sm" variant="outline" onClick={() => router.get('/app/assets/bulk-checkout', { ids: ids.join(',') })}>
                                <LogOut className="h-4 w-4" /> Check out ({ids.length})
                            </Button>
                        )}
                        {can('assets.checkin') && (
                            <Button size="sm" variant="outline" onClick={() => router.get('/app/assets/bulk-checkin', { ids: ids.join(',') })}>
                                <LogIn className="h-4 w-4" /> Check in ({ids.length})
                            </Button>
                        )}
                        {can('assets.edit') && (
                            <Button size="sm" variant="outline" onClick={() => router.get('/app/assets/bulk-edit', { ids: ids.join(',') })}>
                                <PencilLine className="h-4 w-4" /> Edit ({ids.length})
                            </Button>
                        )}
                        <Button size="sm" onClick={() => { setPrintItems(assets.data.filter((r) => ids.includes(r.id)).map(itemFor)); clear(); }}>QR drucken ({ids.length})</Button>
                    </>
                )}
            />
            <QrPrintModal open={!!printItems} items={printItems ?? []} onClose={() => setPrintItems(null)} />
        </AppLayout>
    );
}

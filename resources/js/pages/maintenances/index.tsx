import { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import { type ColumnDef } from '@tanstack/react-table';
import AppLayout from '@/layouts/app-layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Can } from '@/components/can';
import { DataTable } from '@/components/data-table/data-table';
import { visitTable } from '@/components/data-table/use-table-query';
import type { PaginationMeta } from '@/components/data-table/types';
import { MaintenanceDialog } from '@/components/maintenances/maintenance-dialog';
import { MaintenanceRowActions } from '@/components/maintenances/maintenance-row-actions';
import type { MaintenanceRow, Option } from '@/components/maintenances/types';

interface Props {
    maintenances: { data: MaintenanceRow[]; meta: PaginationMeta };
    /** Sum over all filtered rows, not just this page. */
    totalCost: string;
    filterOptions: { types: Option[]; suppliers: Option[] };
    /** Present with maintenances.create or .edit. */
    maintenanceTypeOptions?: Option[];
    supplierOptions?: Option[];
    /** Loaded when the create dialog opens; only for maintenances.create. */
    assetOptions?: Option[] | null;
}

const dash = <span className="text-muted-foreground">—</span>;
const money = new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const SORTABLE = ['title', 'type', 'start_date', 'completion_date', 'cost', 'asset_name', 'supplier_name'];

const STATUS_OPTIONS: Option[] = [{ value: 'open', label: 'Open' }, { value: 'completed', label: 'Completed' }];

export default function MaintenancesIndex({ maintenances, totalCost, filterOptions, maintenanceTypeOptions = [], supplierOptions = [], assetOptions }: Props) {
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState<MaintenanceRow | null>(null);
    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();

    const openCreate = () => {
        setEditing(null);
        setDialogOpen(true);
        if (!assetOptions) router.reload({ only: ['assetOptions'] });
    };
    const openEdit = (m: MaintenanceRow) => { setEditing(m); setDialogOpen(true); };

    const columns: ColumnDef<MaintenanceRow>[] = [
        {
            id: 'asset_name', header: 'Asset',
            cell: ({ row: { original: m } }) => {
                const label = <>{m.asset_name ?? '—'}{m.asset_tag && <span className="text-muted-foreground"> ({m.asset_tag})</span>}</>;
                return m.asset_url ? <Link href={m.asset_url} className="hover:underline">{label}</Link> : <span>{label}</span>;
            },
        },
        {
            id: 'title', header: 'Title',
            cell: ({ row: { original: m } }) => (
                <span className="flex items-center gap-2">{m.title}{m.is_warranty && <Badge variant="secondary">Warranty</Badge>}</span>
            ),
        },
        { id: 'type', header: 'Type', cell: ({ row }) => row.original.type_label },
        { id: 'supplier_name', header: 'Supplier', cell: ({ row }) => row.original.supplier_name ?? dash },
        { id: 'start_date', header: 'Start', cell: ({ row }) => row.original.start_date },
        { id: 'completion_date', header: 'Completion', cell: ({ row }) => row.original.completion_date ?? dash },
        { id: 'days', header: 'Days', cell: ({ row }) => row.original.days },
        { id: 'warranty', header: 'Warranty', cell: ({ row }) => row.original.is_warranty ? 'Yes' : 'No' },
        { id: 'cost', header: 'Cost', cell: ({ row }) => row.original.cost === null ? dash : money.format(Number(row.original.cost)) },
        {
            id: 'status', header: 'Status',
            cell: ({ row }) => <Badge variant={row.original.status === 'open' ? 'default' : 'outline'}>{row.original.status === 'open' ? 'Open' : 'Completed'}</Badge>,
        },
        {
            id: 'actions', header: '', size: 130,
            cell: ({ row }) => <div className="flex justify-end"><MaintenanceRowActions row={row.original} onEdit={openEdit} /></div>,
        },
    ];

    const filters = [
        { key: 'type', label: 'Type', options: filterOptions.types },
        { key: 'supplier_id', label: 'Supplier', options: filterOptions.suppliers },
        { key: 'status', label: 'Status', options: STATUS_OPTIONS },
    ].filter((f) => f.options.length > 0);

    return (
        <AppLayout title="Maintenances" breadcrumbs={[{ label: 'Maintenances' }]}>
            <div className="mb-6 flex items-center justify-between">
                <h1 className="text-2xl font-semibold">Maintenances</h1>
                <Can permission="maintenances.create"><Button onClick={openCreate}>New maintenance</Button></Can>
            </div>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
                <div className="flex flex-wrap items-end gap-3">
                    {([['start_from', 'Start from'], ['start_to', 'Start to']] as const).map(([key, label]) => (
                        <div key={key} className="space-y-1">
                            <Label htmlFor={key} className="text-xs text-muted-foreground">{label}</Label>
                            <Input id={key} type="date" className="w-44" defaultValue={params.get(`filter[${key}]`) ?? ''}
                                onChange={(e) => visitTable('/app/maintenances', { [`filter[${key}]`]: e.target.value })} />
                        </div>
                    ))}
                </div>
                <div className="text-sm font-medium">Total cost: {totalCost}</div>
            </div>
            <DataTable columns={columns} rows={maintenances.data} pagination={maintenances.meta} baseUrl="/app/maintenances"
                sortable={SORTABLE} filters={filters} getRowId={(r) => r.id} />
            <MaintenanceDialog open={dialogOpen} onOpenChange={setDialogOpen} editing={editing} assetOptions={assetOptions}
                typeOptions={maintenanceTypeOptions} supplierOptions={supplierOptions} />
        </AppLayout>
    );
}

import { useEffect, useState } from 'react';
import { Link, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Can } from '@/components/can';
import { DataTable } from '@/components/data-table/data-table';
import { visitTable } from '@/components/data-table/use-table-query';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';
import { MaintenanceDialog } from '@/components/maintenances/maintenance-dialog';
import { MaintenanceRowActions } from '@/components/maintenances/maintenance-row-actions';
import { formatMoney } from '@/components/maintenances/format-money';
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

const DATE_FILTERS = [{ key: 'start_from', label: 'Start from' }, { key: 'start_to', label: 'Start to' }];

const STATUS_OPTIONS: Option[] = [{ value: 'open', label: 'Open' }, { value: 'completed', label: 'Completed' }];

export default function MaintenancesIndex({ maintenances, totalCost, filterOptions, maintenanceTypeOptions = [], supplierOptions = [], assetOptions }: Props) {
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState<MaintenanceRow | null>(null);
    const readDates = () => {
        const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();
        return Object.fromEntries(DATE_FILTERS.map(({ key }) => [key, params.get(`filter[${key}]`) ?? '']));
    };
    const [dates, setDates] = useState(readDates);
    // Follow the URL after each visit, so "Reset filters" or a removed pill empties the fields.
    useEffect(() => setDates(readDates()), [maintenances]);

    const openCreate = () => {
        setEditing(null);
        setDialogOpen(true);
        if (!assetOptions) router.reload({ only: ['assetOptions'] });
    };
    const openEdit = (m: MaintenanceRow) => { setEditing(m); setDialogOpen(true); };

    const columns: TableColumn<MaintenanceRow>[] = [
        {
            key: 'asset_name', label: 'Asset', sortable: true,
            cell: (m) => {
                const label = <>{m.asset_name ?? '—'}{m.asset_tag && <span className="text-muted-foreground"> ({m.asset_tag})</span>}</>;
                return m.asset_url ? <Link href={m.asset_url} className="hover:underline">{label}</Link> : <span>{label}</span>;
            },
        },
        {
            key: 'title', label: 'Title', sortable: true,
            cell: (m) => (
                <span className="flex items-center gap-2">{m.title}{m.is_warranty && <Badge variant="secondary">Warranty</Badge>}</span>
            ),
        },
        { key: 'type', label: 'Type', sortable: true, cell: (row) => row.type_label },
        { key: 'supplier_name', label: 'Supplier', sortable: true, cell: (row) => row.supplier_name ?? dash },
        { key: 'start_date', label: 'Start', sortable: true, cell: (row) => row.start_date },
        { key: 'completion_date', label: 'Completion', sortable: true, cell: (row) => row.completion_date ?? dash },
        { key: 'days', label: 'Days', cell: (row) => row.days },
        { key: 'warranty', label: 'Warranty', cell: (row) => row.is_warranty ? 'Yes' : 'No' },
        { key: 'cost', label: 'Cost', sortable: true, cell: (row) => row.cost === null ? dash : formatMoney(row.cost) },
        {
            key: 'status', label: 'Status',
            cell: (row) => <Badge variant={row.status === 'open' ? 'default' : 'outline'}>{row.status === 'open' ? 'Open' : 'Completed'}</Badge>,
        },
    ];
    const rowActions = (row: MaintenanceRow) => <div className="flex justify-end"><MaintenanceRowActions row={row} onEdit={openEdit} /></div>;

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
            <div className="mb-4 flex justify-end">
                <div className="text-sm font-medium">Total cost: {formatMoney(totalCost)}</div>
            </div>
            <DataTable columns={columns} rows={maintenances.data} pagination={maintenances.meta} baseUrl="/app/maintenances" filters={filters} getRowId={(r) => r.id} actions={rowActions}
                toolbarFilters={DATE_FILTERS}
                toolbar={DATE_FILTERS.map(({ key, label }) => (
                    <div key={key} className="flex items-center gap-2">
                        <Label htmlFor={key} className="text-xs text-muted-foreground">{label}</Label>
                        <Input id={key} type="date" className="w-40" value={dates[key]}
                            onChange={(e) => { setDates({ ...dates, [key]: e.target.value }); visitTable('/app/maintenances', { [`filter[${key}]`]: e.target.value }); }} />
                    </div>
                ))} />
            <MaintenanceDialog open={dialogOpen} onOpenChange={setDialogOpen} editing={editing} assetOptions={assetOptions}
                typeOptions={maintenanceTypeOptions} supplierOptions={supplierOptions} />
        </AppLayout>
    );
}

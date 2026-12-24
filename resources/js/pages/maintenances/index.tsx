import { useEffect, useState } from 'react';
import { Link, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { Badge, Button, Label } from '@noix-dev/brix-react';
import { DatePicker } from '@noix-dev/brix-react/date-picker';
import { ListPage } from '@/components/page/list-page';
import { useCan } from '@/hooks/use-can';
import { DataTable } from '@/components/data-table/data-table';
import { visitTable } from '@/components/data-table/use-table-query';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';
import { MaintenanceDialog } from '@/components/maintenances/maintenance-dialog';
import { useMaintenanceActions } from '@/components/maintenances/maintenance-actions';
import { formatMoney } from '@/components/maintenances/format-money';
import type { MaintenanceRow, Option } from '@/components/maintenances/types';
import { datePickerFormat, formatDate } from '@/lib/format';
import { currentLocale, intlTag, t } from '@/lib/i18n';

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

/** Stored/URL value is YYYY-MM-DD; shown in the locale's date format. */
const displayDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) ? formatDate(v) : v;

const dateFilters = () => [
    { key: 'start_from', label: t('maintenances.filter.start_from'), format: displayDate },
    { key: 'start_to', label: t('maintenances.filter.start_to'), format: displayDate },
];

export default function MaintenancesIndex({ maintenances, totalCost, filterOptions, maintenanceTypeOptions = [], supplierOptions = [], assetOptions }: Props) {
    const DATE_FILTERS = dateFilters();
    const STATUS_OPTIONS: Option[] = [{ value: 'open', label: t('maintenances.status.open') }, { value: 'completed', label: t('maintenances.status.completed') }];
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
    const can = useCan();
    const { menu } = useMaintenanceActions(openEdit);
    const hasRowMenu = can('maintenances.edit') || can('maintenances.delete');

    const columns: TableColumn<MaintenanceRow>[] = [
        {
            key: 'asset_name', label: t('common.asset'), sortable: true,
            cell: (m) => {
                const label = <>{m.asset_name ?? '—'}{m.asset_tag && <span className="text-muted-foreground"> ({m.asset_tag})</span>}</>;
                return m.asset_url ? <Link href={m.asset_url} className="hover:underline">{label}</Link> : <span>{label}</span>;
            },
        },
        {
            key: 'title', label: t('common.title'), sortable: true,
            cell: (m) => (
                <span className="flex items-center gap-2">{m.title}{m.is_warranty && <Badge hue="teal">{t('common.warranty')}</Badge>}</span>
            ),
        },
        { key: 'type', label: t('common.type'), sortable: true, cell: (row) => row.type_label },
        { key: 'supplier_name', label: t('common.supplier'), sortable: true, cell: (row) => row.supplier_name ?? dash },
        { key: 'start_date', label: t('maintenances.col.start'), sortable: true, cell: (row) => row.start_date },
        { key: 'completion_date', label: t('maintenances.col.completion'), sortable: true, cell: (row) => row.completion_date ?? dash },
        { key: 'days', label: t('common.days'), cell: (row) => row.days },
        { key: 'warranty', label: t('common.warranty'), cell: (row) => row.is_warranty ? t('common.yes') : t('common.no') },
        { key: 'cost', label: t('common.cost'), sortable: true, cell: (row) => row.cost === null ? dash : formatMoney(row.cost) },
        {
            key: 'status', label: t('common.status'),
            cell: (row) => <Badge tone={row.status === 'open' ? 'info' : 'success'} dot>{row.status === 'open' ? t('maintenances.status.open') : t('maintenances.status.completed')}</Badge>,
        },
    ];
    const filters = [
        { key: 'type', label: t('common.type'), options: filterOptions.types },
        { key: 'supplier_id', label: t('common.supplier'), options: filterOptions.suppliers },
        { key: 'status', label: t('common.status'), options: STATUS_OPTIONS },
    ].filter((f) => f.options.length > 0);

    return (
        <ListPage title={t('nav.item.maintenances')} breadcrumbs={[{ label: t('nav.item.maintenances') }]} count={maintenances.meta.total}
            actions={can('maintenances.create') ? <Button onClick={openCreate}><Plus className="h-4 w-4" /> {t('maintenances.new')}</Button> : undefined}
            notice={<div className="flex justify-end text-sm font-medium">{t('maintenances.total_cost', { cost: formatMoney(totalCost) })}</div>}>
            <DataTable columns={columns} rows={maintenances.data} pagination={maintenances.meta} baseUrl="/app/maintenances" filters={filters} getRowId={(r) => r.id}
                rowActions={hasRowMenu ? menu : undefined} rowLabel={(r) => r.title} embedded
                toolbarFilters={DATE_FILTERS}
                toolbar={DATE_FILTERS.map(({ key, label }) => (
                    <div key={key} className="flex items-center gap-2">
                        <Label htmlFor={key} className="text-xs text-muted-foreground">{label}</Label>
                        <DatePicker id={key} locale={intlTag(currentLocale())} format={datePickerFormat()} className="w-40" value={dates[key]}
                            onValueChange={(v) => { setDates({ ...dates, [key]: v }); visitTable('/app/maintenances', { [`filter[${key}]`]: v }); }} />
                    </div>
                ))} />
            <MaintenanceDialog open={dialogOpen} onOpenChange={setDialogOpen} editing={editing} assetOptions={assetOptions}
                typeOptions={maintenanceTypeOptions} supplierOptions={supplierOptions} />
        </ListPage>
    );
}

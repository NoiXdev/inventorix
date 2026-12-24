import { Link, router } from '@inertiajs/react';
import { AlertTriangle, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge, Button, type RowMenuAction } from '@noix-dev/brix-react';
import { ListPage } from '@/components/page/list-page';
import { useCan } from '@/hooks/use-can';
import { useConfirm } from '@/hooks/use-confirm';
import { ImportDialog, type ImportColumn } from '@/components/import/import-dialog';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';
import { t } from '@/lib/i18n';

type Option = { value: string; label: string };

interface Row {
    id: string; name: string; category_name: string | null; manufacturer_name: string | null;
    licensed_to_name: string | null; seats: number; free_seats: number; low: boolean;
    expiration_date: string | null; expired: boolean;
}

/** True for a string with more than blanks in it. */
const filled = (value: string | null | undefined): value is string => !!value && value.trim() !== '';

const dash = <span className="text-muted-foreground">—</span>;

const columns = (): TableColumn<Row>[] => [
    {
        key: 'name', label: t('common.name'), sortable: true,
        cell: (row) => {
            const sub = [row.manufacturer_name, row.category_name].filter(filled).join(' · ');
            return (
                <span className="block min-w-0">
                    <span className="block font-semibold">{row.name}</span>
                    {sub && <span className="text-muted-foreground block text-xs">{sub}</span>}
                </span>
            );
        },
    },
    { key: 'category', label: t('common.category'), cell: (row) => row.category_name ?? dash },
    { key: 'manufacturer', label: t('common.manufacturer'), cell: (row) => row.manufacturer_name ?? dash },
    { key: 'licensed_to', label: t('licenses.licensed_to'), cell: (row) => row.licensed_to_name ?? dash },
    {
        key: 'seats', label: t('licenses.free_seats'), sortable: true,
        cell: (row) => (
            <span className={row.low ? 'inline-flex items-center gap-1 font-medium text-destructive' : undefined}>
                {row.low && <AlertTriangle className="h-4 w-4" aria-label={t('licenses.few_free_seats')} />}
                {row.free_seats} / {row.seats}
            </span>
        ),
    },
    {
        key: 'expiration_date', label: t('licenses.expires'), sortable: true,
        cell: (row) => row.expiration_date
            ? <span className="flex items-center gap-2">{row.expiration_date}{row.expired && <Badge tone="danger">{t('licenses.expired')}</Badge>}</span>
            : dash,
    },
];

interface Props {
    licenses: { data: Row[]; meta: PaginationMeta };
    categoryOptions: Option[];
    manufacturerOptions: Option[];
    /** Columns for the import dialog; empty when the user may not import. */
    importColumns?: ImportColumn[];
}

export default function LicensesIndex({ licenses, categoryOptions, manufacturerOptions, importColumns = [] }: Props) {
    const can = useCan();
    const ask = useConfirm();

    const remove = async (row: Row) => {
        if (await ask({ title: t('stock.delete_title', { name: row.name }), confirmLabel: t('common.delete'), destructive: true })) router.delete(`/app/licenses/${row.id}`);
    };

    const rowLabel = (row: Row): string => row.name;

    const rowActions = (row: Row): RowMenuAction[] => [
        ...(can('licenses.edit') ? [{ label: t('common.edit'), icon: Pencil, href: `/app/licenses/${row.id}/edit` }] : []),
        ...(can('licenses.delete') ? [{ label: t('common.delete'), icon: Trash2, danger: true, handler: () => void remove(row) }] : []),
    ];
    const hasRowMenu = can('licenses.edit') || can('licenses.delete');

    const filters = [
        { key: 'category_id', label: t('common.category'), options: categoryOptions },
        { key: 'manufacturer_id', label: t('common.manufacturer'), options: manufacturerOptions },
    ].filter((f) => f.options.length > 0);

    return (
        <ListPage title={t('licenses.title')} breadcrumbs={[{ label: t('licenses.title') }]} count={licenses.meta.total}
            actions={(
                <>
                    <ImportDialog area="licenses" label={t('licenses.import_label')} columns={importColumns} canImport={can('import') && can('licenses.create')} />
                    {can('licenses.create') && <Button asChild><Link href="/app/licenses/create"><Plus className="h-4 w-4" /> {t('licenses.new')}</Link></Button>}
                </>
            )}>
            <DataTable columns={columns()} rows={licenses.data} pagination={licenses.meta} baseUrl="/app/licenses" filters={filters}
                rowHref={(r) => `/app/licenses/${r.id}`} getRowId={(r) => r.id}
                rowActions={hasRowMenu ? rowActions : undefined} rowLabel={rowLabel} embedded />
        </ListPage>
    );
}

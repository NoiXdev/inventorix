import { Link, router } from '@inertiajs/react';
import { AlertTriangle, Pencil, Trash2 } from 'lucide-react';
import { Badge, Button } from '@noix-dev/brix-react';
import AppLayout from '@/layouts/app-layout';
import { Can } from '@/components/can';
import { useCan } from '@/hooks/use-can';
import { useConfirm } from '@/hooks/use-confirm';
import { ImportDialog, type ImportColumn } from '@/components/import/import-dialog';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';

type Option = { value: string; label: string };

interface Row {
    id: string; name: string; category_name: string | null; manufacturer_name: string | null;
    licensed_to_name: string | null; seats: number; free_seats: number; low: boolean;
    expiration_date: string | null; expired: boolean;
}

const dash = <span className="text-muted-foreground">—</span>;

const columns: TableColumn<Row>[] = [
    { key: 'name', label: 'Name', sortable: true, cell: (row) => row.name },
    { key: 'category', label: 'Category', cell: (row) => row.category_name ?? dash },
    { key: 'manufacturer', label: 'Manufacturer', cell: (row) => row.manufacturer_name ?? dash },
    { key: 'licensed_to', label: 'Licensed to', cell: (row) => row.licensed_to_name ?? dash },
    {
        key: 'seats', label: 'Free / seats', sortable: true,
        cell: (row) => (
            <span className={row.low ? 'inline-flex items-center gap-1 font-medium text-destructive' : undefined}>
                {row.low && <AlertTriangle className="h-4 w-4" aria-label="Few free seats" />}
                {row.free_seats} / {row.seats}
            </span>
        ),
    },
    {
        key: 'expiration_date', label: 'Expires', sortable: true,
        cell: (row) => row.expiration_date
            ? <span className="flex items-center gap-2">{row.expiration_date}{row.expired && <Badge tone="danger">Expired</Badge>}</span>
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
        if (await ask({ title: `Delete ${row.name}?`, confirmLabel: 'Delete', destructive: true })) router.delete(`/app/licenses/${row.id}`);
    };

    const rowActions = (row: Row) => {
        const { name } = row;
        return (
            <div className="flex justify-end gap-1">
                <Can permission="licenses.edit"><Button asChild variant="ghost" size="icon" aria-label={`Edit ${name}`} tooltip><Link href={`/app/licenses/${row.id}/edit`}><Pencil className="h-4 w-4" /></Link></Button></Can>
                <Can permission="licenses.delete"><Button variant="ghost" size="icon" aria-label={`Delete ${name}`} tooltip onClick={() => void remove(row)}><Trash2 className="h-4 w-4" /></Button></Can>
            </div>
        );
    };

    const filters = [
        { key: 'category_id', label: 'Category', options: categoryOptions },
        { key: 'manufacturer_id', label: 'Manufacturer', options: manufacturerOptions },
    ].filter((f) => f.options.length > 0);

    return (
        <AppLayout title="Licenses" breadcrumbs={[{ label: 'Licenses' }]}
            actions={(
                <>
                    <ImportDialog area="licenses" label="licenses" columns={importColumns} canImport={can('import') && can('licenses.create')} />
                    <Can permission="licenses.create"><Button asChild><Link href="/app/licenses/create">New license</Link></Button></Can>
                </>
            )}>
            <DataTable columns={columns} rows={licenses.data} pagination={licenses.meta} baseUrl="/app/licenses" filters={filters}
                rowHref={(r) => `/app/licenses/${r.id}`} getRowId={(r) => r.id} actions={rowActions} />
        </AppLayout>
    );
}

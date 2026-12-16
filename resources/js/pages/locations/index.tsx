import { Link, router } from '@inertiajs/react';
import { t, tc } from '@/lib/i18n';
import { Pencil, Trash2 } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@noix-dev/brix-react';
import { useConfirm } from '@/hooks/use-confirm';
import { Can } from '@/components/can';
import { useCan } from '@/hooks/use-can';
import { ImportDialog, type ImportColumn } from '@/components/import/import-dialog';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';
import type { Option } from './location-form';

interface Row {
    id: string; name: string | null; image_url: string | null; parent_path: string | null;
    /** Nesting level in the default (hierarchy) order; 0 when the list is sorted by a column. */
    depth: number;
    city: string | null; country: string | null; country_name: string | null;
    manager_name: string | null; assets_count: number;
}

const dash = <span className="text-muted-foreground">—</span>;

const columns = (): TableColumn<Row>[] => [
    {
        key: 'name',
        label: t('common.name'), sortable: true,
        cell: (row) => (
            <div className="flex items-center gap-2" data-depth={row.depth}
                style={row.depth > 0 ? { paddingLeft: `${row.depth * 16}px` } : undefined}>
                {row.image_url
                    ? <img src={row.image_url} alt="" className="h-6 w-6 rounded border object-contain" />
                    : <span className="h-6 w-6 rounded border bg-muted" aria-hidden="true" />}
                <span>{row.name ?? '—'}</span>
            </div>
        ),
    },
    { key: 'parent', label: t('locations.parent'), cell: (row) => row.parent_path ?? dash },
    { key: 'city', label: t('common.city'), sortable: true, cell: (row) => row.city ?? dash },
    { key: 'country', label: t('common.country'), sortable: true, cell: (row) => row.country_name ?? dash },
    { key: 'manager', label: t('common.manager'), cell: (row) => row.manager_name ?? dash },
    { key: 'assets_count', label: t('common.assets'), sortable: true, cell: (row) => row.assets_count },
];

interface Props {
    locations: { data: Row[]; meta: PaginationMeta };
    countryOptions: Option[];
    parentOptions: Option[];
    /** Columns for the import dialog; empty when the user may not import. */
    importColumns?: ImportColumn[];
}

export default function LocationsIndex({ locations, countryOptions, parentOptions, importColumns = [] }: Props) {
    const ask = useConfirm();
    const remove = async (row: Row) => {
        const n = row.assets_count;
        const description = n > 0 ? tc('locations.assets_remain', n) : undefined;
        if (await ask({ title: row.name ? t('stock.delete_title', { name: row.name }) : t('locations.delete_this'), description, confirmLabel: t('common.delete'), destructive: true })) router.delete(`/app/locations/${row.id}`);
    };

    const rowActions = (row: Row) => {
        const name = row.name ?? t('locations.item_fallback');
        return (
            <div className="flex justify-end gap-1">
                <Can permission="locations.edit"><Button asChild variant="ghost" size="icon" aria-label={t('assets.edit_name', { name })} tooltip><Link href={`/app/locations/${row.id}/edit`}><Pencil className="h-4 w-4" /></Link></Button></Can>
                <Can permission="locations.delete"><Button variant="ghost" size="icon" aria-label={t('assets.delete_name', { name })} tooltip onClick={() => void remove(row)}><Trash2 className="h-4 w-4" /></Button></Can>
            </div>
        );
    };
    const can = useCan();
    const filters = [
        ...(parentOptions.length > 0 ? [{ key: 'parent_id', label: t('locations.parent'), options: parentOptions }] : []),
        ...(countryOptions.length > 0 ? [{ key: 'country', label: t('common.countries'), options: countryOptions }] : []),
    ];

    return (
        <AppLayout title={t('nav.item.locations')} breadcrumbs={[{ label: t('nav.item.locations') }]}
            actions={(
                <>
                    <ImportDialog area="locations" label={t('locations.import_label')} columns={importColumns} canImport={can('import') && can('locations.create')} />
                    <Can permission="locations.create"><Button asChild><Link href="/app/locations/create">{t('locations.new')}</Link></Button></Can>
                </>
            )}>
            <DataTable columns={columns()} rows={locations.data} pagination={locations.meta} baseUrl="/app/locations" filters={filters}
                rowHref={can('locations.edit') ? (r) => `/app/locations/${r.id}/edit` : undefined} getRowId={(r) => r.id} actions={rowActions} />
        </AppLayout>
    );
}

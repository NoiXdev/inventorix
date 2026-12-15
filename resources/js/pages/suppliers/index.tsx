import { Link, router } from '@inertiajs/react';
import { t } from '@/lib/i18n';
import { Pencil, Trash2 } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@noix-dev/brix-react';
import { useConfirm } from '@/hooks/use-confirm';
import { Can } from '@/components/can';
import { useCan } from '@/hooks/use-can';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';
import type { Option } from './supplier-form';

interface Row {
    id: string; name: string; image_url: string | null;
    city: string | null; country: string | null; country_name: string | null;
    contact: string | null; email: string | null; phone: string | null; url: string | null;
}

const dash = <span className="text-muted-foreground">—</span>;

const columns = (): TableColumn<Row>[] => [
    {
        key: 'name',
        label: t('common.name'), sortable: true,
        cell: (row) => (
            <div className="flex items-center gap-2">
                {row.image_url
                    ? <img src={row.image_url} alt="" className="h-6 w-6 rounded border object-contain" />
                    : <span className="h-6 w-6 rounded border bg-muted" aria-hidden="true" />}
                <span>{row.name}</span>
            </div>
        ),
    },
    { key: 'city', label: t('common.city'), sortable: true, cell: (row) => row.city ?? dash },
    { key: 'country', label: t('common.country'), sortable: true, cell: (row) => row.country_name ?? dash },
    { key: 'contact', label: t('form.contact'), sortable: true, cell: (row) => row.contact ?? dash },
    {
        key: 'email', label: t('form.email'),
        cell: (row) => row.email
            ? <a href={`mailto:${row.email}`} className="underline-offset-4 hover:underline">{row.email}</a>
            : dash,
    },
    {
        key: 'phone', label: t('common.phone'),
        cell: (row) => row.phone
            ? <a href={`tel:${row.phone}`} className="underline-offset-4 hover:underline">{row.phone}</a>
            : dash,
    },
];

export default function SuppliersIndex({ suppliers, countryOptions }: { suppliers: { data: Row[]; meta: PaginationMeta }; countryOptions: Option[] }) {
    const ask = useConfirm();
    const remove = async (row: Row) => {
        if (await ask({ title: t('stock.delete_title', { name: row.name }), confirmLabel: t('common.delete'), destructive: true })) router.delete(`/app/suppliers/${row.id}`);
    };

    const rowActions = (row: Row) => {
        const name = row.name;
        return (
            <div className="flex justify-end gap-1">
                <Can permission="suppliers.edit"><Button asChild variant="ghost" size="icon" aria-label={t('assets.edit_name', { name })} tooltip><Link href={`/app/suppliers/${row.id}/edit`}><Pencil className="h-4 w-4" /></Link></Button></Can>
                <Can permission="suppliers.delete"><Button variant="ghost" size="icon" aria-label={t('assets.delete_name', { name })} tooltip onClick={() => void remove(row)}><Trash2 className="h-4 w-4" /></Button></Can>
            </div>
        );
    };
    const can = useCan();
    return (
        <AppLayout title={t('nav.item.suppliers')} breadcrumbs={[{ label: t('nav.item.suppliers') }]}
            actions={<Can permission="suppliers.create"><Button asChild><Link href="/app/suppliers/create">{t('suppliers.new')}</Link></Button></Can>}>
            <DataTable columns={columns()} rows={suppliers.data} pagination={suppliers.meta} baseUrl="/app/suppliers"
                filters={countryOptions.length > 0 ? [{ key: 'country', label: t('common.countries'), options: countryOptions }] : []}
                rowHref={can('suppliers.edit') ? (r) => `/app/suppliers/${r.id}/edit` : undefined} getRowId={(r) => r.id} actions={rowActions} />
        </AppLayout>
    );
}

import { Link, router } from '@inertiajs/react';
import { t } from '@/lib/i18n';
import { Pencil, Trash2 } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Badge, Button } from '@noix-dev/brix-react';
import { useConfirm } from '@/hooks/use-confirm';
import { Can } from '@/components/can';
import { useCan } from '@/hooks/use-can';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';

interface Row { id: string; name: string; fields_count: number; }

const columns = (): TableColumn<Row>[] => [
    { key: 'name', label: t('common.name'), sortable: true, cell: (r) => r.name },
    { key: 'fields_count', label: t('fieldsets.fields'), sortable: true, cell: (row) => <Badge>{row.fields_count}</Badge> },
];

export default function CustomFieldsetsIndex({ customFieldsets }: { customFieldsets: { data: Row[]; meta: PaginationMeta } }) {
    const ask = useConfirm();
    const remove = async (row: Row) => {
        if (await ask({ title: t('stock.delete_title', { name: row.name }), confirmLabel: t('common.delete'), destructive: true })) router.delete(`/app/custom-fieldsets/${row.id}`);
    };

    const rowActions = (row: Row) => {
        const name = row.name;
        return (
            <div className="flex justify-end gap-1">
                <Can permission="customfields.edit"><Button asChild variant="ghost" size="icon" aria-label={t('assets.edit_name', { name })} tooltip><Link href={`/app/custom-fieldsets/${row.id}/edit`}><Pencil className="h-4 w-4" /></Link></Button></Can>
                <Can permission="customfields.delete"><Button variant="ghost" size="icon" aria-label={t('assets.delete_name', { name })} tooltip onClick={() => void remove(row)}><Trash2 className="h-4 w-4" /></Button></Can>
            </div>
        );
    };
    const can = useCan();
    return (
        <AppLayout title={t('nav.item.fieldsets')} breadcrumbs={[{ label: t('nav.item.fieldsets') }]}
            actions={<Can permission="customfields.create"><Button asChild><Link href="/app/custom-fieldsets/create">{t('fieldsets.new')}</Link></Button></Can>}>
            <DataTable columns={columns()} rows={customFieldsets.data} pagination={customFieldsets.meta} baseUrl="/app/custom-fieldsets" rowHref={can('customfields.edit') ? (r) => `/app/custom-fieldsets/${r.id}/edit` : undefined} getRowId={(r) => r.id} actions={rowActions} />
        </AppLayout>
    );
}

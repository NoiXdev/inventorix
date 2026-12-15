import { Link, router } from '@inertiajs/react';
import { t } from '@/lib/i18n';
import { Check, Pencil, Trash2 } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Badge, Button } from '@noix-dev/brix-react';
import { useConfirm } from '@/hooks/use-confirm';
import { Can } from '@/components/can';
import { useCan } from '@/hooks/use-can';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';
import type { Option } from './custom-field-form';

interface Row { id: string; name: string; element: string; element_label: string | null; format: string; is_unique: boolean; fieldsets_count: number; }

const columns = (): TableColumn<Row>[] => [
    { key: 'name', label: t('common.name'), sortable: true, cell: (r) => r.name },
    { key: 'element', label: t('custom_fields.element'), sortable: true, cell: (row) => <Badge>{row.element_label}</Badge> },
    { key: 'format', label: t('custom_fields.format'), cell: (r) => r.format },
    { key: 'is_unique', label: t('custom_fields.unique'), cell: (row) => (row.is_unique ? <Check className="h-4 w-4" aria-label={t('common.yes')} /> : <span className="text-muted-foreground">—</span>) },
    { key: 'fieldsets_count', label: t('nav.item.fieldsets'), sortable: true, cell: (row) => <Badge>{row.fieldsets_count}</Badge> },
];

export default function CustomFieldsIndex({ customFields, elementOptions }: { customFields: { data: Row[]; meta: PaginationMeta }; elementOptions: Option[] }) {
    const ask = useConfirm();
    const remove = async (row: Row) => {
        if (await ask({ title: t('stock.delete_title', { name: row.name }), confirmLabel: t('common.delete'), destructive: true })) router.delete(`/app/custom-fields/${row.id}`);
    };

    const rowActions = (row: Row) => {
        const name = row.name;
        return (
            <div className="flex justify-end gap-1">
                <Can permission="customfields.edit"><Button asChild variant="ghost" size="icon" aria-label={t('assets.edit_name', { name })} tooltip><Link href={`/app/custom-fields/${row.id}/edit`}><Pencil className="h-4 w-4" /></Link></Button></Can>
                <Can permission="customfields.delete"><Button variant="ghost" size="icon" aria-label={t('assets.delete_name', { name })} tooltip onClick={() => void remove(row)}><Trash2 className="h-4 w-4" /></Button></Can>
            </div>
        );
    };
    const can = useCan();
    return (
        <AppLayout title={t('nav.item.custom_fields')} breadcrumbs={[{ label: t('nav.item.custom_fields') }]}
            actions={<Can permission="customfields.create"><Button asChild><Link href="/app/custom-fields/create">{t('custom_fields.new')}</Link></Button></Can>}>
            <DataTable columns={columns()} rows={customFields.data} pagination={customFields.meta} baseUrl="/app/custom-fields" filters={[{ key: 'element', label: t('custom_fields.elements'), options: elementOptions }]}
                rowHref={can('customfields.edit') ? (r) => `/app/custom-fields/${r.id}/edit` : undefined} getRowId={(r) => r.id} actions={rowActions} />
        </AppLayout>
    );
}

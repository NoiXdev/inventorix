import { Link, router } from '@inertiajs/react';
import { t } from '@/lib/i18n';
import { Check, Pencil, Plus, Trash2 } from 'lucide-react';
import { ListPage } from '@/components/page/list-page';
import { Badge, Button, type RowMenuAction } from '@noix-dev/brix-react';
import { useConfirm } from '@/hooks/use-confirm';
import { useCan } from '@/hooks/use-can';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';
import type { Option } from './custom-field-form';

interface Row { id: string; name: string; element: string; element_label: string | null; format: string; is_unique: boolean; fieldsets_count: number; }

const columns = (): TableColumn<Row>[] => [
    { key: 'name', label: t('common.name'), sortable: true, cell: (r) => <span className="font-semibold">{r.name}</span> },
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

    const can = useCan();
    const rowLabel = (row: Row): string => row.name;
    const rowActions = (row: Row): RowMenuAction[] => [
        ...(can('customfields.edit') ? [{ label: t('common.edit'), icon: Pencil, href: `/app/custom-fields/${row.id}/edit` }] : []),
        ...(can('customfields.delete') ? [{ label: t('common.delete'), icon: Trash2, danger: true, handler: () => void remove(row) }] : []),
    ];
    const hasRowMenu = can('customfields.edit') || can('customfields.delete');
    return (
        <ListPage title={t('nav.item.custom_fields')} breadcrumbs={[{ label: t('nav.item.custom_fields') }]} count={customFields.meta.total}
            actions={can('customfields.create') && <Button asChild><Link href="/app/custom-fields/create"><Plus className="h-4 w-4" /> {t('custom_fields.new')}</Link></Button>}>
            <DataTable columns={columns()} rows={customFields.data} pagination={customFields.meta} baseUrl="/app/custom-fields" filters={[{ key: 'element', label: t('custom_fields.elements'), options: elementOptions }]}
                rowHref={can('customfields.edit') ? (r) => `/app/custom-fields/${r.id}/edit` : undefined} getRowId={(r) => r.id}
                rowActions={hasRowMenu ? rowActions : undefined} rowLabel={rowLabel} embedded />
        </ListPage>
    );
}

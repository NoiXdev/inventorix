import { Link, router } from '@inertiajs/react';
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

const columns: TableColumn<Row>[] = [
    { key: 'name', label: 'Name', sortable: true, cell: (r) => r.name },
    { key: 'element', label: 'Element', sortable: true, cell: (row) => <Badge>{row.element_label}</Badge> },
    { key: 'format', label: 'Format', cell: (r) => r.format },
    { key: 'is_unique', label: 'Unique', cell: (row) => (row.is_unique ? <Check className="h-4 w-4" aria-label="Yes" /> : <span className="text-muted-foreground">—</span>) },
    { key: 'fieldsets_count', label: 'Fieldsets', sortable: true, cell: (row) => <Badge>{row.fieldsets_count}</Badge> },
];

export default function CustomFieldsIndex({ customFields, elementOptions }: { customFields: { data: Row[]; meta: PaginationMeta }; elementOptions: Option[] }) {
    const ask = useConfirm();
    const remove = async (row: Row) => {
        if (await ask({ title: `Delete ${row.name}?`, confirmLabel: 'Delete', destructive: true })) router.delete(`/app/custom-fields/${row.id}`);
    };

    const rowActions = (row: Row) => {
        const name = row.name;
        return (
            <div className="flex justify-end gap-1">
                <Can permission="customfields.edit"><Button asChild variant="ghost" size="icon" aria-label={`Edit ${name}`} tooltip><Link href={`/app/custom-fields/${row.id}/edit`}><Pencil className="h-4 w-4" /></Link></Button></Can>
                <Can permission="customfields.delete"><Button variant="ghost" size="icon" aria-label={`Delete ${name}`} tooltip onClick={() => void remove(row)}><Trash2 className="h-4 w-4" /></Button></Can>
            </div>
        );
    };
    const can = useCan();
    return (
        <AppLayout title="Custom fields" breadcrumbs={[{ label: 'Custom fields' }]}
            actions={<Can permission="customfields.create"><Button asChild><Link href="/app/custom-fields/create">New custom field</Link></Button></Can>}>
            <DataTable columns={columns} rows={customFields.data} pagination={customFields.meta} baseUrl="/app/custom-fields" filters={[{ key: 'element', label: 'Elements', options: elementOptions }]}
                rowHref={can('customfields.edit') ? (r) => `/app/custom-fields/${r.id}/edit` : undefined} getRowId={(r) => r.id} actions={rowActions} />
        </AppLayout>
    );
}

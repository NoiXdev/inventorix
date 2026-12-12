import { Link, router } from '@inertiajs/react';
import { Check, Pencil, Trash2 } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Badge, Button } from '@noix-dev/brix-react';
import { useConfirm } from '@/hooks/use-confirm';
import { Can } from '@/components/can';
import { useCan } from '@/hooks/use-can';
import { DataTable } from '@/components/data-table/data-table';
import type { PaginationMeta, TableColumn } from '@/components/data-table/types';
import type { Option } from './category-form';

interface Row {
    id: string; name: string; image_url: string | null;
    category_type: string | null; category_type_label: string | null;
    require_acceptance: boolean; checkin_email: boolean;
}

const flag = (on: boolean) => (on ? <Check className="h-4 w-4" aria-label="Yes" /> : <span className="text-muted-foreground">—</span>);

const columns: TableColumn<Row>[] = [
    {
        key: 'name',
        label: 'Name', sortable: true,
        cell: (row) => (
            <div className="flex items-center gap-2">
                {row.image_url
                    ? <img src={row.image_url} alt="" className="h-6 w-6 rounded border object-contain" />
                    : <span className="h-6 w-6 rounded border bg-muted" aria-hidden="true" />}
                <span>{row.name}</span>
            </div>
        ),
    },
    { key: 'category_type', label: 'Type', sortable: true, cell: (row) => row.category_type_label ? <Badge>{row.category_type_label}</Badge> : '—' },
    { key: 'require_acceptance', label: 'Acceptance', cell: (row) => flag(row.require_acceptance) },
    { key: 'checkin_email', label: 'Check-in email', cell: (row) => flag(row.checkin_email) },
];

export default function CategoriesIndex({ categories, typeOptions }: { categories: { data: Row[]; meta: PaginationMeta }; typeOptions: Option[] }) {
    const ask = useConfirm();
    const remove = async (row: Row) => {
        if (await ask({ title: `Delete ${row.name}?`, confirmLabel: 'Delete', destructive: true })) router.delete(`/app/categories/${row.id}`);
    };

    const rowActions = (row: Row) => {
        const name = row.name;
        return (
            <div className="flex justify-end gap-1">
                <Can permission="categories.edit"><Button asChild variant="ghost" size="icon" aria-label={`Edit ${name}`} tooltip><Link href={`/app/categories/${row.id}/edit`}><Pencil className="h-4 w-4" /></Link></Button></Can>
                <Can permission="categories.delete"><Button variant="ghost" size="icon" aria-label={`Delete ${name}`} tooltip onClick={() => void remove(row)}><Trash2 className="h-4 w-4" /></Button></Can>
            </div>
        );
    };
    const can = useCan();
    return (
        <AppLayout title="Categories" breadcrumbs={[{ label: 'Categories' }]}
            actions={<Can permission="categories.create"><Button asChild><Link href="/app/categories/create">New category</Link></Button></Can>}>
            <DataTable columns={columns} rows={categories.data} pagination={categories.meta} baseUrl="/app/categories" filters={[{ key: 'category_type', label: 'Types', options: typeOptions }]}
                rowHref={can('categories.edit') ? (r) => `/app/categories/${r.id}/edit` : undefined} getRowId={(r) => r.id} actions={rowActions} />
        </AppLayout>
    );
}

import { router } from '@inertiajs/react';
import { Pencil, Trash2, CheckCircle2, RotateCcw } from 'lucide-react';
import { Button } from '@noix-dev/brix-react';
import { notify } from '@/lib/notify';
import { useCan } from '@/hooks/use-can';
import { useConfirm } from '@/hooks/use-confirm';
import type { MaintenanceRow } from './types';

interface Props {
    row: MaintenanceRow;
    onEdit: (row: MaintenanceRow) => void;
}

/** Edit / complete-or-reopen / delete buttons for a maintenance, each behind its permission. */
export function MaintenanceRowActions({ row, onEdit }: Props) {
    const can = useCan();
    const ask = useConfirm();
    const act = (action: 'complete' | 'reopen') =>
        router.post(`/app/maintenances/${row.id}/${action}`, {}, {
            preserveScroll: true,
            onError: (errors) => notify.error(errors.completion_date ?? `Could not ${action === 'complete' ? 'complete' : 'reopen'} the maintenance.`),
        });
    const remove = async () => {
        if (await ask({ title: 'Delete this maintenance?', confirmLabel: 'Delete', destructive: true })) {
            router.delete(`/app/maintenances/${row.id}`, {
                preserveScroll: true,
                onError: () => notify.error('Could not delete the maintenance.'),
            });
        }
    };

    return (
        <div className="flex shrink-0 gap-1">
            {can('maintenances.edit') && <Button variant="ghost" size="icon" aria-label={`Edit ${row.title}`} onClick={() => onEdit(row)} tooltip><Pencil className="h-4 w-4" /></Button>}
            {can('maintenances.edit') && (row.status === 'open' ? (
                <Button variant="ghost" size="icon" aria-label={`Complete ${row.title}`} onClick={() => act('complete')} tooltip><CheckCircle2 className="h-4 w-4" /></Button>
            ) : (
                <Button variant="ghost" size="icon" aria-label={`Reopen ${row.title}`} onClick={() => act('reopen')} tooltip><RotateCcw className="h-4 w-4" /></Button>
            ))}
            {can('maintenances.delete') && <Button variant="ghost" size="icon" aria-label={`Delete ${row.title}`} onClick={() => void remove()} tooltip><Trash2 className="h-4 w-4" /></Button>}
        </div>
    );
}

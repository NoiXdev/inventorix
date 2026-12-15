import { router } from '@inertiajs/react';
import { Pencil, Trash2, CheckCircle2, RotateCcw } from 'lucide-react';
import { Button } from '@noix-dev/brix-react';
import { notify } from '@/lib/notify';
import { useCan } from '@/hooks/use-can';
import { useConfirm } from '@/hooks/use-confirm';
import type { MaintenanceRow } from './types';
import { t } from '@/lib/i18n';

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
            onError: (errors) => notify.error(errors.completion_date ?? (action === 'complete' ? t('maintenances.error.complete') : t('maintenances.error.reopen'))),
        });
    const remove = async () => {
        if (await ask({ title: t('maintenances.delete_title'), confirmLabel: t('common.delete'), destructive: true })) {
            router.delete(`/app/maintenances/${row.id}`, {
                preserveScroll: true,
                onError: () => notify.error(t('maintenances.error.delete')),
            });
        }
    };

    return (
        <div className="flex shrink-0 gap-1">
            {can('maintenances.edit') && <Button variant="ghost" size="icon" aria-label={t('maintenances.edit_name', { title: row.title })} onClick={() => onEdit(row)} tooltip><Pencil className="h-4 w-4" /></Button>}
            {can('maintenances.edit') && (row.status === 'open' ? (
                <Button variant="ghost" size="icon" aria-label={t('maintenances.complete_name', { title: row.title })} onClick={() => act('complete')} tooltip><CheckCircle2 className="h-4 w-4" /></Button>
            ) : (
                <Button variant="ghost" size="icon" aria-label={t('maintenances.reopen_name', { title: row.title })} onClick={() => act('reopen')} tooltip><RotateCcw className="h-4 w-4" /></Button>
            ))}
            {can('maintenances.delete') && <Button variant="ghost" size="icon" aria-label={t('maintenances.delete_name', { title: row.title })} onClick={() => void remove()} tooltip><Trash2 className="h-4 w-4" /></Button>}
        </div>
    );
}

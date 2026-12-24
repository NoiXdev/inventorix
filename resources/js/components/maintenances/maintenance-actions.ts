import { router } from '@inertiajs/react';
import { CheckCircle2, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import type { RowMenuAction } from '@noix-dev/brix-react';
import { notify } from '@/lib/notify';
import { useCan } from '@/hooks/use-can';
import { useConfirm } from '@/hooks/use-confirm';
import { t } from '@/lib/i18n';
import type { MaintenanceRow } from './types';

/** Handlers and the row menu for a maintenance, shared by the list's row menu and the asset detail's icon buttons. */
export function useMaintenanceActions(onEdit: (row: MaintenanceRow) => void) {
    const can = useCan();
    const ask = useConfirm();

    const act = (row: MaintenanceRow, action: 'complete' | 'reopen') =>
        router.post(`/app/maintenances/${row.id}/${action}`, {}, {
            preserveScroll: true,
            onError: (errors) => notify.error(errors.completion_date ?? (action === 'complete' ? t('maintenances.error.complete') : t('maintenances.error.reopen'))),
        });
    const complete = (row: MaintenanceRow) => act(row, 'complete');
    const reopen = (row: MaintenanceRow) => act(row, 'reopen');
    const remove = async (row: MaintenanceRow) => {
        if (await ask({ title: t('maintenances.delete_title'), confirmLabel: t('common.delete'), destructive: true })) {
            router.delete(`/app/maintenances/${row.id}`, {
                preserveScroll: true,
                onError: () => notify.error(t('maintenances.error.delete')),
            });
        }
    };

    const menu = (row: MaintenanceRow): RowMenuAction[] => [
        ...(can('maintenances.edit') ? [
            { label: t('common.edit'), icon: Pencil, handler: () => onEdit(row) },
            row.status === 'open'
                ? { label: t('maintenances.action.complete'), icon: CheckCircle2, handler: () => complete(row) }
                : { label: t('maintenances.action.reopen'), icon: RotateCcw, handler: () => reopen(row) },
        ] : []),
        ...(can('maintenances.delete') ? [{ label: t('common.delete'), icon: Trash2, danger: true, handler: () => void remove(row) }] : []),
    ];

    return { menu, complete, reopen, remove };
}

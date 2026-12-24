import { Pencil, Trash2, CheckCircle2, RotateCcw } from 'lucide-react';
import { Button } from '@noix-dev/brix-react';
import { useCan } from '@/hooks/use-can';
import { useMaintenanceActions } from './maintenance-actions';
import type { MaintenanceRow } from './types';
import { t } from '@/lib/i18n';

interface Props {
    row: MaintenanceRow;
    onEdit: (row: MaintenanceRow) => void;
}

/** Edit / complete-or-reopen / delete buttons for a maintenance, each behind its permission. */
export function MaintenanceRowActions({ row, onEdit }: Props) {
    const can = useCan();
    const { complete, reopen, remove } = useMaintenanceActions(onEdit);

    return (
        <div className="flex shrink-0 gap-1">
            {can('maintenances.edit') && <Button variant="ghost" size="icon" aria-label={t('maintenances.edit_name', { title: row.title })} onClick={() => onEdit(row)} tooltip><Pencil className="h-4 w-4" /></Button>}
            {can('maintenances.edit') && (row.status === 'open' ? (
                <Button variant="ghost" size="icon" aria-label={t('maintenances.complete_name', { title: row.title })} onClick={() => complete(row)} tooltip><CheckCircle2 className="h-4 w-4" /></Button>
            ) : (
                <Button variant="ghost" size="icon" aria-label={t('maintenances.reopen_name', { title: row.title })} onClick={() => reopen(row)} tooltip><RotateCcw className="h-4 w-4" /></Button>
            ))}
            {can('maintenances.delete') && <Button variant="ghost" size="icon" aria-label={t('maintenances.delete_name', { title: row.title })} onClick={() => void remove(row)} tooltip><Trash2 className="h-4 w-4" /></Button>}
        </div>
    );
}

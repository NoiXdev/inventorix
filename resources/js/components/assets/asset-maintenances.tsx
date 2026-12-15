import { useState } from 'react';
import { Badge, Button, EmptyState } from '@noix-dev/brix-react';
import { useCan } from '@/hooks/use-can';
import { MaintenanceRowActions } from '@/components/maintenances/maintenance-row-actions';
import { MaintenanceDialog } from '@/components/maintenances/maintenance-dialog';
import { formatMoney } from '@/components/maintenances/format-money';
import type { MaintenanceRow, Option } from '@/components/maintenances/types';
import { t } from '@/lib/i18n';

interface Props {
    assetId: string;
    maintenances: MaintenanceRow[];
    totalCost: string;
    typeOptions: Option[];
    supplierOptions: Option[];
}

export function AssetMaintenances({ assetId, maintenances, totalCost, typeOptions, supplierOptions }: Props) {
    const can = useCan();
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState<MaintenanceRow | null>(null);

    const openCreate = () => { setEditing(null); setDialogOpen(true); };
    const openEdit = (m: MaintenanceRow) => { setEditing(m); setDialogOpen(true); };

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div className="text-sm font-medium">{t('maintenances.total_cost', { cost: formatMoney(totalCost) })}</div>
                {can('maintenances.create') && <Button onClick={openCreate}>{t('maintenances.add')}</Button>}
            </div>

            {maintenances.length === 0 ? (
                <EmptyState size="block" title={t('maintenances.empty_title')} description={t('maintenances.empty_asset_desc')} />
            ) : (
                <div className="divide-y rounded-md border">
                    {maintenances.map((m) => (
                        <div key={m.id} className="flex items-start gap-3 px-3 py-2 text-sm">
                            <Badge tone={m.status === 'open' ? 'info' : 'neutral'}>{m.type_label}</Badge>
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-medium">{m.title}</span>
                                    {m.is_warranty && <Badge hue="teal">{t('common.warranty')}</Badge>}
                                </div>
                                <div className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                                    {m.supplier_name && <span>{m.supplier_name}</span>}
                                    <span>{t('maintenances.start', { date: m.start_date })}</span>
                                    {m.completion_date && <span>{t('maintenances.completed', { date: m.completion_date })}</span>}
                                    <span>{t('maintenances.days_value', { days: m.days })}</span>
                                    {m.cost !== null && <span>{t('maintenances.cost_value', { cost: formatMoney(m.cost) })}</span>}
                                </div>
                                {m.notes && <div className="mt-1 line-clamp-2 text-xs text-muted-foreground">{m.notes}</div>}
                            </div>
                            <MaintenanceRowActions row={m} onEdit={openEdit} />
                        </div>
                    ))}
                </div>
            )}

            <MaintenanceDialog open={dialogOpen} onOpenChange={setDialogOpen} editing={editing} assetId={assetId}
                typeOptions={typeOptions} supplierOptions={supplierOptions} />
        </div>
    );
}

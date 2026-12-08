import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Pencil, Trash2, CheckCircle2, RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useCan } from '@/hooks/use-can';
import { MaintenanceDialog } from '@/components/maintenances/maintenance-dialog';
import type { MaintenanceRow, Option } from '@/components/maintenances/types';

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
    const act = (id: string, action: 'complete' | 'reopen') =>
        router.post(`/app/maintenances/${id}/${action}`, {}, { preserveScroll: true });
    const remove = (id: string) => {
        if (confirm('Delete this maintenance?')) router.delete(`/app/maintenances/${id}`, { preserveScroll: true });
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div className="text-sm font-medium">Total cost: {totalCost}</div>
                {can('maintenances.create') && <Button onClick={openCreate}>Add maintenance</Button>}
            </div>

            {maintenances.length === 0 ? (
                <p className="text-sm text-muted-foreground">No maintenances.</p>
            ) : (
                <div className="divide-y rounded-md border">
                    {maintenances.map((m) => (
                        <div key={m.id} className="flex items-start gap-3 px-3 py-2 text-sm">
                            <Badge variant={m.status === 'open' ? 'default' : 'outline'}>{m.type_label}</Badge>
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-medium">{m.title}</span>
                                    {m.is_warranty && <Badge variant="secondary">Warranty</Badge>}
                                </div>
                                <div className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                                    {m.supplier_name && <span>{m.supplier_name}</span>}
                                    <span>{m.start_date}</span>
                                    {m.completion_date && <span>{m.completion_date}</span>}
                                    <span title="Days">{m.days}</span>
                                    {m.cost !== null && <span>{m.cost}</span>}
                                </div>
                                {m.notes && <div className="mt-1 line-clamp-2 text-xs text-muted-foreground">{m.notes}</div>}
                            </div>
                            <div className="flex shrink-0 gap-1">
                                {can('maintenances.edit') && <Button variant="ghost" size="icon" aria-label={`Edit ${m.title}`} onClick={() => openEdit(m)}><Pencil className="h-4 w-4" /></Button>}
                                {can('maintenances.edit') && (m.status === 'open' ? (
                                    <Button variant="ghost" size="icon" aria-label={`Complete ${m.title}`} onClick={() => act(m.id, 'complete')}><CheckCircle2 className="h-4 w-4" /></Button>
                                ) : (
                                    <Button variant="ghost" size="icon" aria-label={`Reopen ${m.title}`} onClick={() => act(m.id, 'reopen')}><RotateCcw className="h-4 w-4" /></Button>
                                ))}
                                {can('maintenances.delete') && <Button variant="ghost" size="icon" aria-label={`Delete ${m.title}`} onClick={() => remove(m.id)}><Trash2 className="h-4 w-4" /></Button>}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <MaintenanceDialog open={dialogOpen} onOpenChange={setDialogOpen} editing={editing} assetId={assetId}
                typeOptions={typeOptions} supplierOptions={supplierOptions} />
        </div>
    );
}

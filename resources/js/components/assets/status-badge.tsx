import { Badge, type StateTone } from '@noix-dev/brix-react';

export type StatusType = 'deployable' | 'pending' | 'undeployable' | 'archived';

export interface AssetStatus { id: string; name: string | null; type: StatusType | string }

const TYPE_TONE: Record<string, StateTone> = {
    deployable: 'success',
    pending: 'warning',
    undeployable: 'danger',
    archived: 'neutral',
};

export const STATUS_TYPE_LABELS: Record<StatusType, string> = {
    deployable: 'Deployable',
    pending: 'Pending',
    undeployable: 'Undeployable',
    archived: 'Archived',
};

/** A status label, toned by its type. */
export function StatusBadge({ status }: { status: AssetStatus | null }) {
    if (!status) return <span className="text-muted-foreground">—</span>;

    return (
        <Badge tone={TYPE_TONE[status.type] ?? 'neutral'} dot title={STATUS_TYPE_LABELS[status.type as StatusType]}>
            {status.name ?? '—'}
        </Badge>
    );
}

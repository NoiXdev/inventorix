import { Badge, type StateTone } from '@noix-dev/brix-react';
import { t } from '@/lib/i18n';

export type StatusType = 'deployable' | 'pending' | 'undeployable' | 'archived';

export interface AssetStatus { id: string; name: string | null; type: StatusType | string }

const TYPE_TONE: Record<string, StateTone> = {
    deployable: 'success',
    pending: 'warning',
    undeployable: 'danger',
    archived: 'neutral',
};

/** The tone of a status type; `neutral` for one we do not know. */
export function statusTypeTone(type: string): StateTone {
    return TYPE_TONE[type] ?? 'neutral';
}

export function statusTypeLabel(type: string): string | undefined {
    switch (type) {
        case 'deployable': return t('assets.status_type.deployable');
        case 'pending': return t('assets.status_type.pending');
        case 'undeployable': return t('assets.status_type.undeployable');
        case 'archived': return t('assets.archived');
        default: return undefined;
    }
}

/** A status label, toned by its type. */
export function StatusBadge({ status }: { status: AssetStatus | null }) {
    if (!status) return <span className="text-muted-foreground">—</span>;

    return (
        <Badge tone={statusTypeTone(status.type)} dot title={statusTypeLabel(status.type)}>
            {status.name ?? '—'}
        </Badge>
    );
}

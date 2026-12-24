import { Badge, EmptyState, Timeline, type StateTone, type TimelineItem } from '@noix-dev/brix-react';
import { t } from '@/lib/i18n';

export interface HistoryChange { field: string; label: string; old: string | null; new: string | null; }
export interface HistoryEntry {
    id: number; event: string; event_label: string; causer_name: string;
    created_at: string | null; changes: HistoryChange[]; note?: string | null;
}

const EVENT_TONE: Record<string, StateTone> = {
    created: 'success', updated: 'info', deleted: 'danger', checked_out: 'info', checked_in: 'info',
};

/**
 * The activity of a record as a Brix timeline, in the server's order (newest first). The time is
 * the server's own text, so the entries carry no `at` and are not grouped by day.
 */
export function AssetHistory({ history, label = t('assets.tab.history') }: { history: HistoryEntry[]; label?: string }) {
    const byId = new Map(history.map((e) => [e.id, e]));
    const items: TimelineItem[] = history.map((e) => ({
        id: e.id,
        actor: e.causer_name,
        tone: EVENT_TONE[e.event] ?? 'neutral',
    }));

    return (
        <Timeline
            items={items}
            groupByDay={false}
            label={label}
            empty={<EmptyState size="block" title={t('assets.history.empty_title')} description={t('assets.history.empty_desc')} />}
            action={({ item }) => {
                const e = byId.get(item.id as number)!;
                return (
                    <span className="inline-flex flex-wrap items-center gap-2">
                        <Badge tone={EVENT_TONE[e.event] ?? 'neutral'}>{e.event_label}</Badge>
                        {e.created_at && <span className="text-xs text-muted-foreground">{e.created_at}</span>}
                    </span>
                );
            }}
            body={({ item }) => {
                const e = byId.get(item.id as number)!;
                if (!e.note && e.changes.length === 0) return null;
                return (
                    <div className="space-y-2 text-sm">
                        {e.note && <p className="whitespace-pre-line">{e.note}</p>}
                        {e.changes.length > 0 && (
                            <div className="space-y-1">
                                {e.changes.map((c) => (
                                    <div key={c.field} className="text-muted-foreground">
                                        <span className="font-medium text-foreground">{c.label}</span>
                                        {': '}
                                        <span>{c.old ?? '—'}</span>
                                        <span className="mx-1">→</span>
                                        <span className="text-foreground">{c.new ?? '—'}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                );
            }}
        />
    );
}

import { Ban, CalendarClock, ClipboardCheck, ShieldAlert, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Tabs, type TabItem } from '@noix-dev/brix-react';
import AppLayout from '@/layouts/app-layout';
import { useDetailTab } from '@/hooks/use-detail-tab';
import { t } from '@/lib/i18n';
import type { Signal } from '@/lib/signals';
import type { BreadcrumbItem } from '@/types';
import { PageCard } from './page-card';
import { PageHead } from './page-head';

/** The record's current state in words, then the transitions allowed right now. */
export function StatusBand({ children, actions }: { children: ReactNode; actions?: ReactNode }) {
    return (
        <div data-slot="status-band" className="flex flex-wrap items-center gap-2.5 px-4 pb-3.5 text-[13px]">
            <span className="text-muted-foreground mr-0.5 text-[10.5px] font-bold tracking-[0.08em] uppercase">
                {t('common.status')}
            </span>
            <span className="min-w-0">{children}</span>
            {actions && <span className="ml-auto flex flex-wrap gap-1.5">{actions}</span>}
        </div>
    );
}

const SIGNAL_ICONS: Record<Signal['key'], LucideIcon> = {
    audit: ClipboardCheck,
    checkin: CalendarClock,
    warranty: ShieldAlert,
    blocked: Ban,
};

const SIGNAL_TONES: Record<Signal['tone'], string> = {
    danger: 'text-destructive-on-wash',
    warning: 'text-warning-on-wash',
};

/** What must not be missed before acting, as one line; nothing for no signals. */
export function SignalRow({ signals }: { signals: Signal[] }) {
    if (signals.length === 0) return null;
    const tint = signals.some((signal) => signal.tone === 'danger')
        ? 'bg-[color-mix(in_oklab,var(--destructive)_7%,var(--card))]'
        : 'bg-[color-mix(in_oklab,var(--warning)_7%,var(--card))]';
    return (
        <div
            data-slot="signal-row"
            className={`border-border flex flex-wrap items-center gap-4 border-t px-4 py-2.5 text-[12.5px] ${tint}`}
        >
            {signals.map((signal) => {
                const Icon = SIGNAL_ICONS[signal.key];
                return (
                    <span
                        key={signal.key}
                        data-tone={signal.tone}
                        className={`inline-flex items-center gap-1.5 font-semibold ${SIGNAL_TONES[signal.tone]}`}
                    >
                        <Icon aria-hidden="true" className="size-3.5 shrink-0" />
                        {signal.text}
                    </span>
                );
            })}
        </div>
    );
}

export interface DetailTab {
    value: string;
    label: string;
    count?: number;
    panel: ReactNode;
}

export interface DetailPageProps {
    title: string;
    breadcrumbs: BreadcrumbItem[];
    eyebrow: { label: string; href: string };
    leading?: ReactNode;
    badges?: ReactNode;
    actions?: ReactNode;
    /** A `<StatusBand>`, or left out for a record without a state model. */
    band?: ReactNode;
    signals?: Signal[];
    /** The main bar, underlined; `tabs[0]` is the overview and opens by default. One tab draws no bar. */
    tabs: DetailTab[];
    /** The lower bar, pills, below a thick separator: what happened around the record. */
    activity?: DetailTab[];
    /** The accessible name of the main tab list. */
    listLabel: string;
}

/** Brix tab items; a count is handed on only when it is above zero. */
function itemsOf(tabs: DetailTab[]): TabItem[] {
    return tabs.map(({ value, label, count }) => (count !== undefined && count > 0 ? { value, label, count } : { value, label }));
}

function panelsOf(tabs: DetailTab[]): Record<string, ReactNode> {
    return Object.fromEntries(tabs.map((tab) => [tab.value, <div className="p-4">{tab.panel}</div>]));
}

/**
 * A detail page: one card holding the head, the status band, the signal row, the main tabs (the
 * active one kept in `?tab=`) and, below a thick separator, the activity tabs.
 */
export function DetailPage({
    title,
    breadcrumbs,
    eyebrow,
    leading,
    badges,
    actions,
    band,
    signals = [],
    tabs,
    activity,
    listLabel,
}: DetailPageProps) {
    const [tab, setTab] = useDetailTab(tabs.map((item) => item.value));

    return (
        <AppLayout title={title} breadcrumbs={breadcrumbs} pageHeader={false}>
            <PageCard shape>
                <PageHead title={title} eyebrow={eyebrow} leading={leading} badges={badges} actions={actions} />
                {band}
                <SignalRow signals={signals} />
                {tabs.length === 1 ? (
                    <section aria-label={listLabel} className="border-border border-t p-4">{tabs[0].panel}</section>
                ) : (
                    <Tabs
                        variant="underline"
                        kind="tabs"
                        items={itemsOf(tabs)}
                        value={tab}
                        onValueChange={(value) => setTab(value)}
                        listLabel={listLabel}
                        panels={panelsOf(tabs)}
                        barClass="border-t"
                    />
                )}
                {activity && activity.length > 0 && (
                    <div data-slot="detail-activity" className="border-muted border-t-8 pt-3">
                        <Tabs
                            variant="pill"
                            kind="tabs"
                            items={itemsOf(activity)}
                            listLabel={t('detail.activity')}
                            panels={panelsOf(activity)}
                            barClass="px-4"
                        />
                    </div>
                )}
            </PageCard>
        </AppLayout>
    );
}

import { formatDate } from '@/lib/format';
import { tc } from '@/lib/i18n';

/** The warning window of each signal, in days. */
export interface SignalWindows {
    audit: number;
    checkin: number;
    warranty: number;
}

export interface Signal {
    key: 'audit' | 'checkin' | 'warranty' | 'blocked';
    tone: 'danger' | 'warning';
    text: string;
}

export interface SignalDates {
    /** ISO yyyy-mm-dd, as every date below. */
    nextAuditDate: string | null;
    expectedCheckin: string | null;
    warrantyEnd: string | null;
}

const DAY_MS = 86_400_000;

/** The calendar day of an ISO date as a day number (UTC midnight), so no timezone shifts it. */
function dayNumber(iso: string): number | null {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
    if (!m) return null;
    return Math.round(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / DAY_MS);
}

/** The text keys of each signal: before today, then from today to the end of the window. */
const TEXTS: Record<Exclude<Signal['key'], 'blocked'>, { danger: string; warning: string }> = {
    audit: { danger: 'signals.audit.overdue', warning: 'signals.audit.due' },
    checkin: { danger: 'signals.checkin.overdue', warning: 'signals.checkin.due' },
    warranty: { danger: 'signals.warranty.ended', warning: 'signals.warranty.ending' },
};

function signalFor(key: Exclude<Signal['key'], 'blocked'>, iso: string | null, window: number, today: number): Signal | null {
    if (!iso) return null;
    const day = dayNumber(iso);
    if (day === null) return null;
    const ahead = day - today;
    if (ahead > window) return null;
    const tone: Signal['tone'] = ahead < 0 ? 'danger' : 'warning';
    const text = tc(TEXTS[key][tone], Math.abs(ahead), { date: formatDate(iso) });
    return { key, tone, text };
}

/**
 * What must not be missed on an asset, in the order audit, checkin, warranty: a date before
 * `today` is `danger` (overdue, or for the warranty, ended), a date from `today` up to and
 * including `today + window` days a `warning`, anything later or unset nothing. `today` is
 * passed in, so the function stays pure.
 */
export function assetSignals(dates: SignalDates, windows: SignalWindows, today: string): Signal[] {
    const now = dayNumber(today);
    if (now === null) return [];
    return [
        signalFor('audit', dates.nextAuditDate, windows.audit, now),
        signalFor('checkin', dates.expectedCheckin, windows.checkin, now),
        signalFor('warranty', dates.warrantyEnd, windows.warranty, now),
    ].filter((signal): signal is Signal => signal !== null);
}

/** An action refused right now, as a signal: one warning carrying the reason, nothing without one. */
export function blockedSignal(reason: string | null): Signal[] {
    return reason === null ? [] : [{ key: 'blocked', tone: 'warning', text: reason }];
}

/** The browser's own calendar day as yyyy-mm-dd; `toISOString()` would give the UTC day. */
export function localToday(): string {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

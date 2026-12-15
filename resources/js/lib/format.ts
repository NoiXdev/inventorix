import { currentLocale, intlTag } from '@/lib/i18n';

/** What every formatter renders for a missing value. */
const DASH = '—';

const cache = new Map<string, Intl.NumberFormat | Intl.DateTimeFormat>();

function numberFormat(digits: number): Intl.NumberFormat {
    const tag = intlTag(currentLocale());
    const id = `n|${tag}|${digits}`;
    let f = cache.get(id) as Intl.NumberFormat | undefined;
    if (!f) {
        f = new Intl.NumberFormat(tag, { minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: true });
        cache.set(id, f);
    }
    return f;
}

function dateFormat(withTime: boolean): Intl.DateTimeFormat {
    const tag = intlTag(currentLocale());
    const id = `d|${tag}|${withTime}`;
    let f = cache.get(id) as Intl.DateTimeFormat | undefined;
    if (!f) {
        f = new Intl.DateTimeFormat(tag, {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            ...(withTime ? { hour: '2-digit', minute: '2-digit', hour12: false } : {}),
        });
        cache.set(id, f);
    }
    return f;
}

const empty = (v: unknown): boolean => v === null || v === undefined || v === '';

/** A number (or the decimal string the backend sends) with `digits` fraction digits. */
export function formatNumber(v: number | string | null, digits = 0): string {
    if (empty(v)) return DASH;
    const n = Number(v);
    if (Number.isNaN(n)) return String(v);
    return numberFormat(digits).format(n);
}

/** An amount with two decimals and no currency symbol. */
export function formatMoney(v: number | string | null): string {
    return formatNumber(v, 2);
}

/**
 * A date-only string (`2026-12-15`) is a calendar day, not UTC midnight, so it is built in local
 * time; anything else (ISO or `Y-m-d H:i:s`) goes through Date.
 */
function parse(iso: string): Date | null {
    const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    const date = day ? new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3])) : new Date(iso.replace(' ', 'T'));
    return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(iso: string | null): string {
    if (empty(iso)) return DASH;
    const date = parse(iso as string);
    return date ? dateFormat(false).format(date) : (iso as string);
}

export function formatDateTime(iso: string | null): string {
    if (empty(iso)) return DASH;
    const date = parse(iso as string);
    return date ? dateFormat(true).format(date) : (iso as string);
}

/** The typed and shown format of the date pickers: de 15.12.2026, en (en-GB) 15/12/2026. */
export function datePickerFormat(): 'DD.MM.YYYY' | 'DD/MM/YYYY' {
    return currentLocale() === 'en' ? 'DD/MM/YYYY' : 'DD.MM.YYYY';
}

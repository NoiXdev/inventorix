import { router } from '@inertiajs/react';

export function buildTableUrl(
    baseUrl: string,
    params: Record<string, string>,
    currentSearch: string = typeof window !== 'undefined' ? window.location.search : '',
): string {
    const search = new URLSearchParams(currentSearch);
    for (const [key, value] of Object.entries(params)) {
        if (value === '') search.delete(key);
        else search.set(key, value);
    }
    // Any param change other than paging itself resets to page 1.
    if (!('page' in params)) search.set('page', '1');
    return `${baseUrl}?${search.toString()}`;
}

/**
 * The query of the last visit that has not landed yet, and the address it was sent from. A
 * second change made before Inertia replaced the URL (a filter picked right after typing)
 * builds on it instead of on the stale address, so the first change is not lost.
 */
let pending: { from: string; query: string } | null = null;

/** Forgets an in-flight query; a table calls it when it mounts on a freshly loaded page. */
export function forgetPendingQuery(): void {
    pending = null;
}

export function visitTable(baseUrl: string, params: Record<string, string>): void {
    const from = window.location.href;
    const current = pending?.from === from ? pending.query : window.location.search;
    const url = buildTableUrl(baseUrl, params, current);
    const query = url.slice(url.indexOf('?'));
    pending = { from, query };
    router.get(url, {}, {
        preserveState: true,
        preserveScroll: true,
        replace: true,
        onFinish: () => { if (pending?.query === query) pending = null; },
    });
}

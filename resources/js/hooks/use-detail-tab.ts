import { router } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState } from 'react';

/** The value of `param` in the address bar, or null. */
function readParam(param: string): string | null {
    if (typeof window === 'undefined') return null;
    return new URLSearchParams(window.location.search).get(param);
}

/**
 * The active tab of a detail page, kept in `?tab=` (or `param`). A missing or unknown value opens
 * `values[0]`, which carries no parameter.
 *
 * A change goes through Inertia's client-side `router.replace`, never `history.replaceState`:
 * Inertia keeps its page object in `history.state`, and Back and Forward read it from there. The
 * other query parameters are kept. The tab is held in React state as well, so the bar answers at
 * once.
 */
export function useDetailTab(values: string[], param = 'tab'): [string, (value: string) => void] {
    const [chosen, setChosen] = useState<string | null>(() => readParam(param));
    const first = values[0] ?? '';
    const active = chosen !== null && values.includes(chosen) ? chosen : first;
    // The tab last shown or chosen, read by `select` so a repeated change for the same tab (a
    // press and the focus after it) writes the address once.
    const latest = useRef(active);
    useEffect(() => {
        latest.current = active;
    }, [active]);

    const select = useCallback(
        (value: string) => {
            if (value === latest.current) return;
            latest.current = value;
            setChosen(value);
            const query = new URLSearchParams(window.location.search);
            if (value === first) query.delete(param);
            else query.set(param, value);
            const search = query.toString();
            router.replace({
                url: `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`,
                preserveState: true,
                preserveScroll: true,
            });
        },
        [first, param],
    );

    return [active, select];
}

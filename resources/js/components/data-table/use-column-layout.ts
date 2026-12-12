import { useEffect, useState } from 'react';

/**
 * The stored shape is the one the TanStack table wrote, kept so saved layouts still load:
 * `order` lists column keys (unknown ones are ignored), `visibility` maps a key to whether it
 * is shown (absent means the column's default), `sizing` holds widths from the old resizable
 * columns and is carried along untouched.
 */
export interface ColumnLayout {
    order: string[];
    sizing: Record<string, number>;
    visibility: Record<string, boolean>;
}

interface LayoutColumn {
    key: string;
    defaultVisible?: boolean;
    hideable?: boolean;
}

const EMPTY: ColumnLayout = { order: [], sizing: {}, visibility: {} };

const storageKey = (key: string) => `data-table:${key}`;

function load(key: string): ColumnLayout {
    try {
        const raw = localStorage.getItem(storageKey(key));
        return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY;
    } catch {
        return EMPTY;
    }
}

/**
 * Per-table column order and visibility, persisted in localStorage so a user's layout
 * survives Inertia visits and reloads. Storage failures (private mode, quota) silently fall
 * back to the default layout.
 */
export function useColumnLayout(key: string) {
    const [layout, setLayout] = useState<ColumnLayout>(() => load(key));

    useEffect(() => {
        try {
            localStorage.setItem(storageKey(key), JSON.stringify(layout));
        } catch {
            // ignore
        }
    }, [key, layout]);

    return [layout, setLayout] as const;
}

/** Every column key in the stored order; stale keys dropped, columns added since appended. */
function orderedKeys(layout: ColumnLayout, columns: LayoutColumn[]): string[] {
    const keys = columns.map((c) => c.key);
    return [...layout.order.filter((k) => keys.includes(k)), ...keys.filter((k) => !layout.order.includes(k))];
}

/** The keys to show, in display order. */
export function visibleKeysOf(layout: ColumnLayout, columns: LayoutColumn[]): string[] {
    const byKey = new Map(columns.map((c) => [c.key, c]));
    return orderedKeys(layout, columns).filter((k) => {
        const column = byKey.get(k)!;
        return column.hideable === false || (layout.visibility[k] ?? column.defaultVisible !== false);
    });
}

/**
 * The layout after the column menu asked for `keys` (shown columns, in display order). Merged
 * into the stored maps, so a column not rendered right now (a permission-gated or custom
 * column) keeps its saved place and visibility.
 */
export function withVisibleKeys(layout: ColumnLayout, columns: LayoutColumn[], keys: string[]): ColumnLayout {
    const rendered = new Set(columns.map((c) => c.key));
    const shown = new Set(keys);
    const next = [...keys, ...orderedKeys(layout, columns).filter((k) => !shown.has(k))];
    const stored = [...new Set([...layout.order, ...columns.map((c) => c.key)])];
    // Rendered columns take the slots rendered columns held; the others stay where they were.
    let i = 0;
    return {
        ...layout,
        order: stored.map((k) => (rendered.has(k) ? next[i++] : k)),
        visibility: {
            ...layout.visibility,
            ...Object.fromEntries(columns.filter((c) => c.hideable !== false).map((c) => [c.key, shown.has(c.key)])),
        },
    };
}

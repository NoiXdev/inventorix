import type { ReactNode } from 'react';

export interface PaginationMeta {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
}

export interface FilterConfig {
    key: string;
    label: string;
    options: { value: string; label: string }[];
}

/** One column of a server-side index table. `key` is also the sort key sent as `sort=`. */
export interface TableColumn<T> {
    key: string;
    label: string;
    sortable?: boolean;
    align?: 'start' | 'end';
    /** Hidden until the user turns it on in the column menu. */
    defaultVisible?: boolean;
    /** `false` keeps the column on screen and out of the column menu. */
    hideable?: boolean;
    cell: (row: T) => ReactNode;
}

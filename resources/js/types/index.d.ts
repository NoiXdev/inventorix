export interface User {
    id: string;
    name: string | null;
    email: string | null;
}

/** Effective permissions of the signed-in user, keyed by catalogue value (e.g. `assets.edit`). */
export type Can = Record<string, boolean>;

export interface PageProps {
    auth: { user: User | null; can: Can };
    flash: { success: string | null; error: string | null; warning: string | null };
    /** Status labels shown under Assets in the sidebar. */
    statusNav: { id: string; name: string | null; count: number; type: 'deployable' | 'pending' | 'undeployable' | 'archived' }[];
    /** The result of the last spreadsheet import (flashed), shown by AppLayout. */
    importResult?: import('@/components/import/import-result').ImportResultData | null;
    /** The signed-in user's effective language (shared by HandleInertiaRequests). */
    locale: 'de' | 'en';
    availableLocales: ('de' | 'en')[];
    [key: string]: unknown;
}

export interface BreadcrumbItem {
    label: string;
    href?: string;
}

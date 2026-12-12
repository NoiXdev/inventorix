import type { ReactNode } from 'react';
import { Button } from '@noix-dev/brix-react';

interface Props {
    count: number;
    onClear: () => void;
    children?: ReactNode;
}

/** The strip above a table while rows are selected: the count, the page's bulk actions, and a way out. */
export function BulkActionBar({ count, onClear, children }: Props) {
    return (
        <div
            role="region"
            aria-label="Bulk actions"
            className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted px-3 py-2 text-sm"
        >
            <span className="font-semibold tabular-nums" aria-live="polite">{count} selected</span>
            <div className="flex flex-wrap items-center gap-2">{children}</div>
            <Button type="button" variant="ghost" size="sm" className="ml-auto" onClick={onClear}>
                Clear selection
            </Button>
        </div>
    );
}

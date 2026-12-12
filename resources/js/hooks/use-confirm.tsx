import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { ConfirmDialog } from '@noix-dev/brix-react';

export interface ConfirmOptions {
    title: string;
    description?: string;
    confirmLabel?: string;
    destructive?: boolean;
}

interface Request extends ConfirmOptions {
    resolve: (answer: boolean) => void;
}

/*
 * One pending question at a time, kept outside React so that `useConfirm` works anywhere in the
 * tree, also in a page component that renders the layout (and so the dialog) below itself.
 */
let current: Request | null = null;
let hosts = 0;
const listeners = new Set<() => void>();

function publish(next: Request | null) {
    current = next;
    listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

function settle(answer: boolean) {
    const request = current;
    if (!request) return;
    publish(null);
    request.resolve(answer);
}

function ask(options: ConfirmOptions): Promise<boolean> {
    if (hosts === 0) {
        console.error('useConfirm: no <ConfirmProvider /> is mounted, so the question was answered "no".');
        return Promise.resolve(false);
    }
    // A new question replaces one still open; the old one is answered "no".
    settle(false);
    return new Promise<boolean>((resolve) => publish({ ...options, resolve }));
}

/** Returns an async question: resolves `true` when the reader confirms, `false` otherwise. */
export function useConfirm(): (options: ConfirmOptions) => Promise<boolean> {
    return useCallback(ask, []);
}

/** Draws the one Brix `ConfirmDialog` the `useConfirm` questions appear in. Mount it once per page. */
export function ConfirmProvider() {
    const request = useSyncExternalStore(subscribe, () => current, () => null);
    // The last question stays drawn while the dialog fades out, so its words and tone do not flip.
    const [shown, setShown] = useState<Request | null>(null);
    if (request !== null && request !== shown) setShown(request);

    // Counted so that a question asked with no dialog on the page is answered at once.
    useEffect(() => {
        hosts++;
        return () => {
            hosts--;
            if (hosts === 0) settle(false);
        };
    }, []);

    return (
        <ConfirmDialog
            open={request !== null}
            onOpenChange={(open) => { if (!open) settle(false); }}
            title={shown?.title ?? ''}
            description={shown?.description}
            confirmLabel={shown?.confirmLabel}
            tone={shown?.destructive ? 'danger' : 'default'}
            onConfirm={() => settle(true)}
        />
    );
}

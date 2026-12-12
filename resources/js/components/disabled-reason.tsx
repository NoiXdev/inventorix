import { useId, type ReactElement } from 'react';
import { Tooltip } from '@noix-dev/brix-react';

/**
 * A button that may be disabled for a reason. With a reason, the button is wrapped so the reason
 * shows as a tooltip (a disabled button gets no pointer events; the span carries it), and the
 * button is described by a visually hidden copy of the reason for screen readers.
 */
export function DisabledReason({ reason, children }: { reason: string | null; children: (describedBy?: string) => ReactElement }) {
    const id = useId();
    if (!reason) return children(undefined);
    return (
        <>
            <Tooltip trigger={<span tabIndex={0}>{children(id)}</span>} content={reason} />
            <span id={id} className="sr-only">{reason}</span>
        </>
    );
}

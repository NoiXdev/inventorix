import type { ReactNode } from 'react';

interface PageCardProps {
    /** Marks the card as a page shape, so Brix page density reaches it. */
    shape?: boolean;
    className?: string;
    children: ReactNode;
}

/** The one card a page lives in. */
export function PageCard({ shape = false, className, children }: PageCardProps) {
    return (
        <section data-slot="page-card" data-brix-page-shape={shape ? '' : undefined} className={className}>
            {children}
        </section>
    );
}

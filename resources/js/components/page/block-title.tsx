import type { ReactNode } from 'react';

/** The small uppercase title above a block of a page (an overview group, a section). */
export function BlockTitle({ id, children }: { id?: string; children: ReactNode }) {
    return <h2 id={id} className="text-brand-ink mb-2 text-[10.5px] font-bold tracking-[0.08em] uppercase">{children}</h2>;
}

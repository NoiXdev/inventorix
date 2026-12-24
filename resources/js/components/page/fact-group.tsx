import type { ReactNode } from 'react';
import { DescriptionList, type DescriptionItem } from '@noix-dev/brix-react';

/** A fact whose value is drawn by the page (a link, badges, a multi-line text) rather than as text. */
export type Fact = DescriptionItem & { node?: ReactNode };

/** One titled group of the overview grid. A fact with a `node` is drawn as that node; one without falls back to its text. */
export function FactGroup({ title, items }: { title: string; items: Fact[] }) {
    return (
        <section data-slot="overview-group" className="min-w-0">
            <h2 className="text-brand-ink mb-2 text-[10.5px] font-bold tracking-[0.08em] uppercase">{title}</h2>
            <DescriptionList layout="columns" items={items} value={(item) => (item as Fact).node} />
        </section>
    );
}

/** The two-column grid that holds the groups. */
export function FactGrid({ children }: { children: ReactNode }) {
    return <div className="grid gap-x-8 gap-y-5 lg:grid-cols-2">{children}</div>;
}

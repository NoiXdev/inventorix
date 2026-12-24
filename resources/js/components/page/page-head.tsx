import { Link } from '@inertiajs/react';
import { ArrowUp, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { PageHeader } from '@noix-dev/brix-react';
import { formatNumber } from '@/lib/format';
import { tc } from '@/lib/i18n';

/** A 44px square carrying a section's icon, for the head of a list or form page. */
export function IconTile({ icon: Icon }: { icon: LucideIcon }) {
    return (
        <span
            aria-hidden="true"
            data-slot="icon-tile"
            className="bg-accent-tint text-primary-on-wash inline-flex size-11 shrink-0 items-center justify-center rounded-[var(--radius)]"
        >
            <Icon className="size-5" />
        </span>
    );
}

export interface PageHeadProps {
    title: string;
    /** Small monospace line above the title; a link when href is set. */
    eyebrow?: { label: string; href?: string };
    leading?: ReactNode;
    /** Drawn beside the title; hidden when null or undefined. */
    count?: number | null;
    badges?: ReactNode;
    actions?: ReactNode;
}

const EYEBROW = 'text-primary mb-1 inline-flex items-center gap-1 font-mono text-[11.5px]';
const EYEBROW_LINK = `${EYEBROW} rounded no-underline hover:underline outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background`;

export function PageHead({ title, eyebrow, leading, count, badges, actions }: PageHeadProps) {
    const hasCount = count !== null && count !== undefined;
    return (
        <div data-slot="page-head-root">
            <PageHeader
                titleAs="h1"
                title={title}
                leading={leading}
                back={
                    eyebrow ? (
                        eyebrow.href ? (
                            <Link href={eyebrow.href} className={EYEBROW_LINK}>
                                <ArrowUp aria-hidden="true" className="size-3" />
                                {eyebrow.label}
                            </Link>
                        ) : (
                            <span className={EYEBROW}>{eyebrow.label}</span>
                        )
                    ) : undefined
                }
                badges={
                    hasCount || badges ? (
                        <>
                            {hasCount && (
                                <>
                                    <span data-slot="page-head-count" aria-hidden="true" className="text-muted-foreground text-sm font-medium tabular-nums">
                                        {formatNumber(count)}
                                    </span>
                                    <span className="sr-only">{tc('common.results_count', count, { count: formatNumber(count) })}</span>
                                </>
                            )}
                            {badges}
                        </>
                    ) : undefined
                }
                actions={actions}
            />
        </div>
    );
}

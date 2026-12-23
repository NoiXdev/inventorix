import { Link } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { PageHeader } from '@noix-dev/brix-react';
import { formatNumber } from '@/lib/format';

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

const EYEBROW = 'text-muted-foreground mb-1 block font-mono text-[11.5px] tracking-wide uppercase';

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
                            <Link href={eyebrow.href} className={`${EYEBROW} hover:text-foreground hover:underline`}>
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
                                <span data-slot="page-head-count" className="text-muted-foreground text-sm font-medium tabular-nums">
                                    {formatNumber(count)}
                                </span>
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

import type { ReactNode } from 'react';
import AppLayout from '@/layouts/app-layout';
import { useNavEntry } from '@/hooks/use-nav-entry';
import type { BreadcrumbItem } from '@/types';
import { PageCard } from './page-card';
import { IconTile, PageHead } from './page-head';

export interface PlainPageProps {
    title: string;
    breadcrumbs: BreadcrumbItem[];
    actions?: ReactNode;
    /** Replaces the default nav-group eyebrow. */
    eyebrow?: { label: string; href?: string };
    /** Set to false for pages that render under another page's URL (error pages): no nav icon tile or nav-group eyebrow. */
    nav?: boolean;
    children: ReactNode;
}

/** One card with the nav head, for a page that is neither a list, a detail nor a form. */
export function PlainPage({ title, breadcrumbs, actions, eyebrow, nav = true, children }: PlainPageProps) {
    const navEntry = useNavEntry();
    const entry = nav ? navEntry : null;
    return (
        <AppLayout title={title} breadcrumbs={breadcrumbs}>
            <PageCard>
                <PageHead
                    title={title}
                    leading={entry ? <IconTile icon={entry.item.icon} /> : undefined}
                    eyebrow={eyebrow ?? (entry ? { label: entry.group.label } : undefined)}
                    actions={actions}
                />
                {children}
            </PageCard>
        </AppLayout>
    );
}

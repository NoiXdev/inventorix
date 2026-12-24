import { usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import AppLayout from '@/layouts/app-layout';
import { ImportResult } from '@/components/import/import-result';
import { navEntryFor } from '@/config/nav';
import type { BreadcrumbItem, PageProps } from '@/types';
import { PageCard } from './page-card';
import { IconTile, PageHead } from './page-head';

export interface ListPageProps {
    title: string;
    breadcrumbs: BreadcrumbItem[];
    /** Pass pagination.total. */
    count?: number | null;
    actions?: ReactNode;
    /** The `<DataTable embedded … />`. */
    children: ReactNode;
}

/** A list page: one card holding the head, the import result and the embedded table. */
export function ListPage({ title, breadcrumbs, count, actions, children }: ListPageProps) {
    const { url, props } = usePage<PageProps>();
    const entry = navEntryFor(url.split('?')[0]);

    return (
        <AppLayout title={title} breadcrumbs={breadcrumbs} pageHeader={false}>
            <PageCard>
                <PageHead
                    title={title}
                    leading={entry ? <IconTile icon={entry.item.icon} /> : undefined}
                    eyebrow={entry ? { label: entry.group.label } : undefined}
                    count={count}
                    actions={actions}
                />
                {props.importResult && <ImportResult result={props.importResult} />}
                {children}
            </PageCard>
        </AppLayout>
    );
}

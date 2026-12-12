import { Breadcrumbs as BrixBreadcrumbs } from '@noix-dev/brix-react';
import type { BreadcrumbItem } from '@/types';

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
    if (items.length === 0) return null;
    return <BrixBreadcrumbs items={items.map((item) => ({ label: item.label, to: item.href }))} />;
}

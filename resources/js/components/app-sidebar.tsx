import { usePage } from '@inertiajs/react';
import { useState } from 'react';
import { NavGroup, NavItem, NavSidebar } from '@noix-dev/brix-react';
import { navGroups, type NavGroupId } from '@/config/nav';
import { useCan } from '@/hooks/use-can';
import type { PageProps } from '@/types';
import { t } from '@/lib/i18n';

const STORAGE_KEY = 'inventorix.nav.closedGroups';

const DOT_CLASS = {
    deployable: 'bg-success',
    pending: 'bg-warning',
    undeployable: 'bg-destructive',
    archived: 'bg-muted-foreground',
} as const;

function readClosed(): string[] {
    try {
        const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
        return Array.isArray(raw) ? raw.filter((v): v is string => typeof v === 'string') : [];
    } catch {
        return [];
    }
}

function writeClosed(ids: string[]): void {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    } catch {
        // Storage unavailable: the fold lasts for this page view only.
    }
}

export function AppSidebar({ className }: { className?: string }) {
    const { url, props } = usePage<PageProps>();
    const [path, query = ''] = url.split('?');
    const statusFilter = new URLSearchParams(query).get('filter[status_id]');
    const statusNav = props.statusNav ?? [];
    const can = useCan();
    // Same rule as DashboardController: without any permission the dashboard just redirects to My items.
    const authCan = props.auth?.can;
    const hasAnyPermission = !!authCan && !Array.isArray(authCan) && Object.values(authCan).some((v) => v === true);
    const groups = navGroups
        .map((group) => ({ ...group, items: group.items.filter((item) => (item.href !== '/app' || hasAnyPermission) && (!item.permission || [item.permission].flat().every((p) => can(p)))) }))
        .filter((group) => group.items.length > 0);

    // Stored folds. The group holding the current page is drawn open regardless, without touching
    // the stored list; `pressed` lets the user still fold it during this visit to the page.
    const [closed, setClosed] = useState<string[]>(readClosed);
    const [pressed, setPressed] = useState<{ path: string; ids: NavGroupId[] }>({ path, ids: [] });
    const pressedIds = pressed.path === path ? pressed.ids : [];

    function toggle(id: NavGroupId, drawnOpen: boolean) {
        const next = drawnOpen ? [...new Set([...closed, id])] : closed.filter((c) => c !== id);
        setClosed(next);
        writeClosed(next);
        setPressed({ path, ids: [...pressedIds, id] });
    }

    return (
        <NavSidebar aria-label={t('nav.main')} className={className}>
            {groups.map((group) => {
                const holdsCurrent = group.items.some((item) => item.match(path));
                const drawnOpen = !closed.includes(group.id) || (holdsCurrent && !pressedIds.includes(group.id));
                return (
                    <NavGroup key={group.id} label={group.label} open={drawnOpen} onOpenChange={() => toggle(group.id, drawnOpen)}>
                        {group.items.map((item) => {
                            const isAssets = item.href === '/app/assets';
                            // A status entry below Assets is highlighted instead of Assets itself.
                            const active = item.match(path) && !(isAssets && path === '/app/assets' && statusNav.some((s) => s.id === statusFilter));
                            const Icon = item.icon;
                            return [
                                <NavItem key={item.href} to={item.href} current={active} label={item.label} icon={<Icon />}>
                                    {item.label}
                                </NavItem>,
                                ...(isAssets ? statusNav.map((s) => (
                                    <NavItem key={`status-${s.id}`} to={`/app/assets?filter[status_id]=${s.id}`}
                                        current={path === '/app/assets' && statusFilter === s.id}
                                        label={s.name ?? ''} className="ps-9">
                                        {/* Own count, not NavItem's: that one draws nothing for 0 and feeds the "waiting" total. */}
                                        <span className="flex items-center gap-2">
                                            <span data-slot="status-dot" aria-hidden="true" className={`size-2 shrink-0 rounded-full ${DOT_CLASS[s.type] ?? DOT_CLASS.archived}`} />
                                            <span className="min-w-0 flex-1 truncate">{s.name}</span>
                                            <span className="text-xs tabular-nums text-muted-foreground">{s.count}</span>
                                        </span>
                                    </NavItem>
                                )) : []),
                            ];
                        })}
                    </NavGroup>
                );
            })}
        </NavSidebar>
    );
}

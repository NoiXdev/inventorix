import { usePage } from '@inertiajs/react';
import { NavItem, NavSection, NavSidebar } from '@noix-dev/brix-react';
import { navGroups } from '@/config/nav';
import { useCan } from '@/hooks/use-can';
import type { PageProps } from '@/types';
import { t } from '@/lib/i18n';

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

    return (
        <NavSidebar aria-label={t('nav.main')} className={className}>
            {groups.map((group) => (
                <NavSection key={group.label} title={group.label}>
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
                                        <span className="min-w-0 flex-1 truncate">{s.name}</span>
                                        <span className="text-xs tabular-nums text-muted-foreground">{s.count}</span>
                                    </span>
                                </NavItem>
                            )) : []),
                        ];
                    })}
                </NavSection>
            ))}
        </NavSidebar>
    );
}

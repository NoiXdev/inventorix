import { BarChart3, LayoutDashboard, Boxes, Cable, LayoutList, ListPlus, CircleDot, Shapes, TrendingDown, Factory, FileSignature, MapPin, Package, QrCode, Settings as SettingsIcon, Truck, Users, UsersRound, ClipboardCheck, KeyRound, Droplets, BadgeCheck, Building2, Cpu, PackagePlus, Backpack, Wrench } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { t } from '@/lib/i18n';

/*
 * Labels are getters: t() runs when a label is read (at render), never when this module loads,
 * because the dictionary is only loaded after module evaluation.
 */
export interface NavItem {
    readonly label: string;
    href: string;
    icon: LucideIcon;
    match: (path: string) => boolean;
    /** Catalogue permission(s) needed to see the entry, all of them; omitted = always visible. */
    permission?: string | string[];
}

/** The path is the entry's own page or one below it (not a sibling sharing its prefix, like /app/custom-fieldsets for /app/custom-fields). */
const under = (base: string) => (path: string) => path === base || path.startsWith(`${base}/`);

export type NavGroupId = 'overview' | 'inventory' | 'master_data' | 'administration' | 'operations' | 'reports' | 'settings' | 'tools';

export interface NavGroup {
    id: NavGroupId;
    readonly label: string;
    items: NavItem[];
}

// Only the areas that exist in Spec 1. Later specs append here.
export const navGroups: NavGroup[] = [
    {
        id: 'overview',
        get label() { return t('nav.group.overview'); },
        items: [
            { get label() { return t('nav.item.dashboard'); }, href: '/app', icon: LayoutDashboard, match: (p) => p === '/app' },
            { get label() { return t('nav.item.my_items'); }, href: '/app/my-items', icon: Backpack, match: under('/app/my-items') },
        ],
    },
    {
        id: 'inventory',
        get label() { return t('nav.group.inventory'); },
        items: [
            { get label() { return t('nav.item.assets'); }, href: '/app/assets', icon: Package, match: (p) => under('/app/assets')(p) && p !== '/app/assets/audit', permission: 'assets.view' },
            { get label() { return t('nav.item.maintenances'); }, href: '/app/maintenances', icon: Wrench, match: under('/app/maintenances'), permission: 'maintenances.view' },
            { get label() { return t('nav.item.licenses'); }, href: '/app/licenses', icon: KeyRound, match: under('/app/licenses'), permission: 'licenses.view' },
            { get label() { return t('nav.item.accessories'); }, href: '/app/accessories', icon: Cable, match: under('/app/accessories') , permission: 'accessories.view' },
            { get label() { return t('nav.item.consumables'); }, href: '/app/consumables', icon: Droplets, match: under('/app/consumables'), permission: 'consumables.view' },
            { get label() { return t('nav.item.components'); }, href: '/app/components', icon: Cpu, match: under('/app/components'), permission: 'components.view' },
            { get label() { return t('nav.item.kits'); }, href: '/app/kits', icon: PackagePlus, match: under('/app/kits'), permission: 'kits.view' },
        ],
    },
    {
        id: 'master_data',
        get label() { return t('nav.group.master_data'); },
        items: [
            { get label() { return t('nav.item.manufacturers'); }, href: '/app/manufacturers', icon: Factory, match: under('/app/manufacturers') , permission: 'manufacturers.view' },
            { get label() { return t('nav.item.suppliers'); }, href: '/app/suppliers', icon: Truck, match: under('/app/suppliers') , permission: 'suppliers.view' },
            { get label() { return t('nav.item.locations'); }, href: '/app/locations', icon: MapPin, match: under('/app/locations') , permission: 'locations.view' },
            { get label() { return t('nav.item.categories'); }, href: '/app/categories', icon: Shapes, match: under('/app/categories') , permission: 'categories.view' },
            { get label() { return t('nav.item.asset_models'); }, href: '/app/asset-models', icon: Boxes, match: under('/app/asset-models') , permission: 'models.view' },
            { get label() { return t('nav.item.depreciations'); }, href: '/app/depreciations', icon: TrendingDown, match: under('/app/depreciations') , permission: 'depreciations.view' },
        ],
    },
    {
        id: 'administration',
        get label() { return t('nav.group.administration'); },
        items: [
            { get label() { return t('nav.item.users'); }, href: '/app/users', icon: Users, match: under('/app/users') , permission: 'users.view' },
            { get label() { return t('nav.item.departments'); }, href: '/app/departments', icon: Building2, match: under('/app/departments'), permission: 'departments.view' },
            { get label() { return t('nav.item.groups'); }, href: '/app/groups', icon: UsersRound, match: under('/app/groups'), permission: 'superuser' },
            { get label() { return t('nav.item.status_labels'); }, href: '/app/status-labels', icon: CircleDot, match: under('/app/status-labels') , permission: 'statuslabels.view' },
            { get label() { return t('nav.item.custom_fields'); }, href: '/app/custom-fields', icon: ListPlus, match: under('/app/custom-fields') , permission: 'customfields.view' },
            { get label() { return t('nav.item.fieldsets'); }, href: '/app/custom-fieldsets', icon: LayoutList, match: under('/app/custom-fieldsets') , permission: 'customfields.view' },
        ],
    },
    {
        id: 'operations',
        get label() { return t('nav.group.operations'); },
        items: [
            { get label() { return t('nav.item.audit'); }, href: '/app/assets/audit', icon: ClipboardCheck, match: (p) => p === '/app/assets/audit', permission: ['assets.view', 'assets.audit'] },
            { get label() { return t('nav.item.handovers'); }, href: '/app/handovers', icon: FileSignature, match: under('/app/handovers') , permission: 'handovers.view' },
        ],
    },
    {
        id: 'reports',
        get label() { return t('nav.group.reports'); },
        items: [
            { get label() { return t('nav.item.acceptances'); }, href: '/app/acceptances', icon: BadgeCheck, match: under('/app/acceptances'), permission: 'reports.view' },
            { get label() { return t('nav.item.reports'); }, href: '/app/reports', icon: BarChart3, match: under('/app/reports') , permission: 'reports.view' },
        ],
    },
    {
        id: 'settings',
        get label() { return t('nav.group.settings'); },
        items: [
            { get label() { return t('nav.item.settings'); }, href: '/app/settings', icon: SettingsIcon, match: under('/app/settings') , permission: 'superuser' },
        ],
    },
    {
        id: 'tools',
        get label() { return t('nav.group.tools'); },
        items: [
            { get label() { return t('nav.item.qr_generator'); }, href: '/app/qr-generator', icon: QrCode, match: under('/app/qr-generator') , permission: 'assets.create' },
        ],
    },
];

export type NavEntry = { group: NavGroup; item: NavItem };

/** The nav entry that owns a path: the first item whose `match` accepts it. */
export function navEntryFor(path: string): NavEntry | null {
    for (const group of navGroups) {
        const item = group.items.find((i) => i.match(path));
        if (item) return { group, item };
    }
    return null;
}

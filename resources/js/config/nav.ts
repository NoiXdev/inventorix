import { BarChart3, LayoutDashboard, Boxes, Cable, LayoutList, ListPlus, CircleDot, Shapes, TrendingDown, Factory, FileSignature, MapPin, Package, QrCode, Settings as SettingsIcon, Truck, Users, UsersRound, ClipboardCheck, KeyRound, Droplets, BadgeCheck, Building2, Cpu, PackagePlus, Backpack, Wrench } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface NavItem {
    label: string;
    href: string;
    icon: LucideIcon;
    match: (path: string) => boolean;
    /** Catalogue permission(s) needed to see the entry, all of them; omitted = always visible. */
    permission?: string | string[];
}

/** The path is the entry's own page or one below it (not a sibling sharing its prefix, like /app/custom-fieldsets for /app/custom-fields). */
const under = (base: string) => (path: string) => path === base || path.startsWith(`${base}/`);

export interface NavGroup {
    label: string;
    items: NavItem[];
}

// Only the areas that exist in Spec 1. Later specs append here.
export const navGroups: NavGroup[] = [
    {
        label: 'Overview',
        items: [
            { label: 'Dashboard', href: '/app', icon: LayoutDashboard, match: (p) => p === '/app' },
            { label: 'My items', href: '/app/my-items', icon: Backpack, match: under('/app/my-items') },
        ],
    },
    {
        label: 'Inventory',
        items: [
            { label: 'Assets', href: '/app/assets', icon: Package, match: (p) => under('/app/assets')(p) && p !== '/app/assets/audit', permission: 'assets.view' },
            { label: 'Maintenances', href: '/app/maintenances', icon: Wrench, match: under('/app/maintenances'), permission: 'maintenances.view' },
            { label: 'Licenses', href: '/app/licenses', icon: KeyRound, match: under('/app/licenses'), permission: 'licenses.view' },
            { label: 'Accessories', href: '/app/accessories', icon: Cable, match: under('/app/accessories') , permission: 'accessories.view' },
            { label: 'Consumables', href: '/app/consumables', icon: Droplets, match: under('/app/consumables'), permission: 'consumables.view' },
            { label: 'Components', href: '/app/components', icon: Cpu, match: under('/app/components'), permission: 'components.view' },
            { label: 'Kits', href: '/app/kits', icon: PackagePlus, match: under('/app/kits'), permission: 'kits.view' },
            { label: 'Manufacturers', href: '/app/manufacturers', icon: Factory, match: under('/app/manufacturers') , permission: 'manufacturers.view' },
            { label: 'Suppliers', href: '/app/suppliers', icon: Truck, match: under('/app/suppliers') , permission: 'suppliers.view' },
            { label: 'Locations', href: '/app/locations', icon: MapPin, match: under('/app/locations') , permission: 'locations.view' },
            { label: 'Categories', href: '/app/categories', icon: Shapes, match: under('/app/categories') , permission: 'categories.view' },
            { label: 'Asset models', href: '/app/asset-models', icon: Boxes, match: under('/app/asset-models') , permission: 'models.view' },
            { label: 'Depreciations', href: '/app/depreciations', icon: TrendingDown, match: under('/app/depreciations') , permission: 'depreciations.view' },
        ],
    },
    {
        label: 'Administration',
        items: [
            { label: 'Users', href: '/app/users', icon: Users, match: under('/app/users') , permission: 'users.view' },
            { label: 'Departments', href: '/app/departments', icon: Building2, match: under('/app/departments'), permission: 'departments.view' },
            { label: 'Groups', href: '/app/groups', icon: UsersRound, match: under('/app/groups'), permission: 'superuser' },
            { label: 'Status labels', href: '/app/status-labels', icon: CircleDot, match: under('/app/status-labels') , permission: 'statuslabels.view' },
            { label: 'Custom fields', href: '/app/custom-fields', icon: ListPlus, match: under('/app/custom-fields') , permission: 'customfields.view' },
            { label: 'Fieldsets', href: '/app/custom-fieldsets', icon: LayoutList, match: under('/app/custom-fieldsets') , permission: 'customfields.view' },
        ],
    },
    {
        label: 'Operations',
        items: [
            { label: 'Audit', href: '/app/assets/audit', icon: ClipboardCheck, match: (p) => p === '/app/assets/audit', permission: ['assets.view', 'assets.audit'] },
            { label: 'Handovers', href: '/app/handovers', icon: FileSignature, match: under('/app/handovers') , permission: 'handovers.view' },
        ],
    },
    {
        label: 'Reports',
        items: [
            { label: 'Acceptances', href: '/app/acceptances', icon: BadgeCheck, match: under('/app/acceptances'), permission: 'reports.view' },
            { label: 'Reports', href: '/app/reports', icon: BarChart3, match: under('/app/reports') , permission: 'reports.view' },
        ],
    },
    {
        label: 'Settings',
        items: [
            { label: 'Settings', href: '/app/settings', icon: SettingsIcon, match: under('/app/settings') , permission: 'superuser' },
        ],
    },
    {
        label: 'Tools',
        items: [
            { label: 'QR Generator', href: '/app/qr-generator', icon: QrCode, match: under('/app/qr-generator') , permission: 'assets.create' },
        ],
    },
];

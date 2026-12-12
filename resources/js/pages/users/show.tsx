import { Link, router } from '@inertiajs/react';
import { UserMinus } from 'lucide-react';
import {
    Badge, Button, Card, CardContent, CardHeader, CardTitle, DescriptionList, DetailLayout, EmptyState, Tabs,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow, type DescriptionItem, type TabItem,
} from '@noix-dev/brix-react';
import { notify } from '@/lib/notify';
import AppLayout from '@/layouts/app-layout';
import { useCan } from '@/hooks/use-can';
import { useConfirm } from '@/hooks/use-confirm';
import { HeldLicenses, type HeldLicense } from '@/components/licenses/held-licenses';
import { HeldAccessories, type HeldAccessory } from '@/components/accessories/held-accessories';
import { HandedConsumables, type HandedConsumable } from '@/components/consumables/handed-consumables';
import { StatusBadge, type AssetStatus } from '@/components/assets/status-badge';

interface AssetRow { id: string; name: string | null; asset_tag: string | null; model_name: string | null; serial: string | null; status: AssetStatus | null; location_name: string | null }
interface Props {
    user: { id: string; name: string | null; firstname: string; lastname: string; email: string | null; login_enabled: boolean; assets_count: number;
        employee_num?: string | null; jobtitle?: string | null; department_id?: string | null; department_name?: string | null;
        manager?: { id: string; name: string | null } | null; location_name?: string | null;
        phone?: string | null; mobile?: string | null; start_date?: string | null; end_date?: string | null; notes?: string | null;
    };
    assets: AssetRow[];
    /** Group names. */
    groups: string[];
    /** Granted permissions only matter; false entries are skipped. */
    effective: Record<string, boolean>;
    /** Whether the current user may edit or delete this user (UserPolicy::manage). */
    canManage?: boolean;
    /** Whether the current user may check anything in, i.e. use the offboarding page. */
    canOffboard?: boolean;
    /** License seats this user holds; null without licenses.view. */
    licenses?: HeldLicense[] | null;
    /** Accessories checked out to this user; null without accessories.view. */
    accessories?: HeldAccessory[] | null;
    /** Consumables handed to this user; null without consumables.view. */
    consumables?: HandedConsumable[] | null;
}

// Group the granted permission keys by section (`assets.view` -> assets); keys without a dot are system flags.
function bySection(effective: Record<string, boolean>): [string, string[]][] {
    const sections = new Map<string, string[]>();
    for (const [key, granted] of Object.entries(effective)) {
        if (!granted) continue;
        const section = key.includes('.') ? key.split('.')[0] : 'system';
        sections.set(section, [...(sections.get(section) ?? []), key]);
    }
    return [...sections.entries()];
}

/** A fact whose value is drawn by the page (a link, a multi-line text) rather than as text. */
type Fact = DescriptionItem & { node?: React.ReactNode };

export default function UserShow({ user, assets, groups = [], effective = {}, canManage = false, canOffboard = false, licenses = null, accessories = null, consumables = null }: Props) {
    const can = useCan();
    const ask = useConfirm();
    const sections = bySection(effective);
    const title = user.name ?? user.email ?? 'User';

    const remove = async () => {
        if (await ask({ title: 'Delete this user?', confirmLabel: 'Delete', destructive: true })) {
            router.delete(`/app/users/${user.id}`, { onError: (errors) => notify.error(errors.user ?? 'Could not delete the user.') });
        }
    };

    const facts: Fact[] = [
        { label: 'Email', value: user.email },
        { label: 'Employee number', value: user.employee_num },
        { label: 'Job title', value: user.jobtitle },
        {
            label: 'Department', value: user.department_name,
            node: user.department_name && user.department_id
                ? <Link className="hover:underline" href={`/app/users?filter[department_id]=${user.department_id}`}>{user.department_name}</Link>
                : undefined,
        },
        {
            label: 'Manager', value: user.manager ? (user.manager.name ?? '—') : null,
            node: user.manager ? <Link className="hover:underline" href={`/app/users/${user.manager.id}`}>{user.manager.name ?? '—'}</Link> : undefined,
        },
        { label: 'Location', value: user.location_name },
        { label: 'Phone', value: user.phone },
        { label: 'Mobile', value: user.mobile },
        { label: 'Start date', value: user.start_date },
        { label: 'End date', value: user.end_date },
        ...(user.notes ? [{ label: 'Notes', value: user.notes, node: <span className="min-w-0 break-words whitespace-pre-line">{user.notes}</span> }] : []),
    ];

    const summary = (
        <Card>
            <CardContent>
                <DescriptionList items={facts} columns={1} value={(item) => (item as Fact).node} />
            </CardContent>
        </Card>
    );

    const assetList = (
        <Card>
            <CardHeader><CardTitle>Assigned assets ({user.assets_count})</CardTitle></CardHeader>
            <CardContent>
                {assets.length === 0 ? (
                    <EmptyState size="block" title="No assets are assigned to this user." />
                ) : (
                    <Table>
                        <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Model</TableHead><TableHead>Serial</TableHead><TableHead>Status</TableHead><TableHead>Location</TableHead></TableRow></TableHeader>
                        <TableBody>
                            {assets.map((a) => (
                                <TableRow key={a.id} className="cursor-pointer" onClick={() => router.visit(`/app/assets/${a.id}`)}>
                                    <TableCell>
                                        <Link href={`/app/assets/${a.id}`} className="font-medium hover:underline" onClick={(e: React.MouseEvent) => e.stopPropagation()}>
                                            {a.name ?? a.asset_tag ?? '—'}
                                        </Link>
                                    </TableCell>
                                    <TableCell>{a.model_name ?? '—'}</TableCell>
                                    <TableCell>{a.serial ?? '—'}</TableCell>
                                    <TableCell><StatusBadge status={a.status} /></TableCell>
                                    <TableCell>{a.location_name ?? '—'}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </CardContent>
        </Card>
    );

    const permissions = (
        <div className="grid gap-4 lg:grid-cols-2">
            <Card>
                <CardHeader><CardTitle>Groups</CardTitle></CardHeader>
                <CardContent>
                    {groups.length === 0 ? (
                        <EmptyState size="block" title="This user is not in any group." />
                    ) : (
                        <div className="flex flex-wrap gap-1">{groups.map((g) => <Badge key={g}>{g}</Badge>)}</div>
                    )}
                </CardContent>
            </Card>
            <Card>
                <CardHeader><CardTitle>Effective permissions</CardTitle></CardHeader>
                <CardContent>
                    {sections.length === 0 ? (
                        <EmptyState size="block" title="This user has no permissions." />
                    ) : (
                        <dl className="space-y-2">
                            {sections.map(([section, keys]) => (
                                <div key={section} className="flex flex-wrap items-center gap-1">
                                    <dt className="w-28 text-xs font-medium tracking-wider text-muted-foreground uppercase">{section}</dt>
                                    <dd className="flex flex-wrap gap-1">{keys.map((k) => <Badge key={k} tone="info">{k}</Badge>)}</dd>
                                </div>
                            ))}
                        </dl>
                    )}
                </CardContent>
            </Card>
        </div>
    );

    const consumableCount = (consumables ?? []).reduce((n, c) => n + c.qty, 0);
    const tabs: TabItem[] = [
        { value: 'assets', label: `Assets (${user.assets_count})` },
        ...(licenses ? [{ value: 'licenses', label: `Licenses (${licenses.length})` }] : []),
        ...(accessories ? [{ value: 'accessories', label: `Accessories (${accessories.length})` }] : []),
        ...(consumables ? [{ value: 'consumables', label: `Consumables (${consumableCount})` }] : []),
        { value: 'permissions', label: 'Permissions' },
    ];

    return (
        <AppLayout
            title={title}
            breadcrumbs={[{ label: 'Users', href: '/app/users' }, { label: user.name ?? 'User' }]}
            badges={<Badge tone={user.login_enabled ? 'success' : 'neutral'}>{user.login_enabled ? 'Login enabled' : 'No login'}</Badge>}
            actions={(
                <>
                    {canOffboard && <Button asChild variant="outline"><Link href={`/app/users/${user.id}/offboard`}><UserMinus className="h-4 w-4" />Offboarding</Link></Button>}
                    {can('users.delete') && canManage && <Button variant="destructive" onClick={() => void remove()}>Delete</Button>}
                    {can('users.edit') && canManage && <Button asChild><Link href={`/app/users/${user.id}/edit`}>Edit</Link></Button>}
                </>
            )}
        >
            <DetailLayout nav={summary}>
                <Tabs
                    className="gap-4"
                    listLabel="User sections"
                    items={tabs}
                    defaultValue="assets"
                    panels={{
                        assets: assetList,
                        ...(licenses ? { licenses: <HeldLicenses licenses={licenses} empty="No license seats are checked out to this user." /> } : {}),
                        ...(accessories ? { accessories: <HeldAccessories accessories={accessories} empty="No accessories are checked out to this user." /> } : {}),
                        ...(consumables ? { consumables: <HandedConsumables consumables={consumables} /> } : {}),
                        permissions,
                    }}
                />
            </DetailLayout>
        </AppLayout>
    );
}

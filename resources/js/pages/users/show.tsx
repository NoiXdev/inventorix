import { Link, router } from '@inertiajs/react';
import { t } from '@/lib/i18n';
import { UserMinus } from 'lucide-react';
import {
    Badge, Button, Card, CardContent, CardHeader, CardTitle, DescriptionList, EmptyState, RecordAvatar,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@noix-dev/brix-react';
import { notify } from '@/lib/notify';
import { DetailPage, type DetailTab } from '@/components/page/detail-page';
import { DeleteAction } from '@/components/page/delete-action';
import { FactGrid, FactGroup } from '@/components/page/fact-group';
import { useCan } from '@/hooks/use-can';
import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { initialsOf } from '@/lib/text';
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

export default function UserShow({ user, assets, groups = [], effective = {}, canManage = false, canOffboard = false, licenses = null, accessories = null, consumables = null }: Props) {
    const can = useCan();
    const sections = bySection(effective);
    const title = user.name ?? user.email ?? t('users.fallback');
    const eyebrow = useRecordEyebrow(user.employee_num);

    const overview = (
        <div className="space-y-5">
            <FactGrid>
                <FactGroup title={t('common.general')} items={[
                    { label: t('form.email'), value: user.email },
                    { label: t('users.employee_number'), value: user.employee_num },
                    { label: t('users.job_title'), value: user.jobtitle },
                    {
                        label: t('common.department'), value: user.department_name,
                        node: user.department_name && user.department_id
                            ? <Link className="hover:underline" href={`/app/users?filter[department_id]=${user.department_id}`}>{user.department_name}</Link>
                            : undefined,
                    },
                    {
                        label: t('common.manager'), value: user.manager ? (user.manager.name ?? '—') : null,
                        node: user.manager ? <Link className="hover:underline" href={`/app/users/${user.manager.id}`}>{user.manager.name ?? '—'}</Link> : undefined,
                    },
                    { label: t('common.location'), value: user.location_name },
                ]} />
                <FactGroup title={t('form.contact')} items={[
                    { label: t('common.phone'), value: user.phone },
                    { label: t('common.mobile'), value: user.mobile },
                ]} />
                <FactGroup title={t('users.employment')} items={[
                    { label: t('users.start_date'), value: user.start_date },
                    { label: t('users.end_date'), value: user.end_date },
                ]} />
            </FactGrid>
            {user.notes && (
                <DescriptionList items={[
                    { label: t('common.notes'), value: user.notes },
                ]} value={() => <span className="min-w-0 break-words whitespace-pre-line">{user.notes}</span>} />
            )}
        </div>
    );

    const assetList = assets.length === 0 ? (
        <EmptyState size="block" title={t('users.no_assets')} />
    ) : (
        <Table>
            <TableHeader><TableRow><TableHead>{t('common.name')}</TableHead><TableHead>{t('common.model')}</TableHead><TableHead>{t('common.serial')}</TableHead><TableHead>{t('common.status')}</TableHead><TableHead>{t('common.location')}</TableHead></TableRow></TableHeader>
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
    );

    const permissions = (
        <div className="grid gap-4 lg:grid-cols-2">
            <Card>
                <CardHeader><CardTitle>{t('nav.item.groups')}</CardTitle></CardHeader>
                <CardContent>
                    {groups.length === 0 ? (
                        <EmptyState size="block" title={t('users.no_groups')} />
                    ) : (
                        <div className="flex flex-wrap gap-1">{groups.map((g) => <Badge key={g}>{g}</Badge>)}</div>
                    )}
                </CardContent>
            </Card>
            <Card>
                <CardHeader><CardTitle>{t('users.effective_permissions')}</CardTitle></CardHeader>
                <CardContent>
                    {sections.length === 0 ? (
                        <EmptyState size="block" title={t('users.no_permissions')} />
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
    const tabs: DetailTab[] = [
        { value: 'overview', label: t('detail.overview'), panel: overview },
        { value: 'assets', label: t('common.assets'), count: user.assets_count, panel: assetList },
        ...(licenses ? [{ value: 'licenses', label: t('nav.item.licenses'), count: licenses.length, panel: <HeldLicenses licenses={licenses} empty={t('users.no_licenses')} /> }] : []),
        ...(accessories ? [{ value: 'accessories', label: t('nav.item.accessories'), count: accessories.length, panel: <HeldAccessories accessories={accessories} empty={t('users.no_accessories')} /> }] : []),
        ...(consumables ? [{ value: 'consumables', label: t('nav.item.consumables'), count: consumableCount, panel: <HandedConsumables consumables={consumables} /> }] : []),
        { value: 'permissions', label: t('common.permissions'), panel: permissions },
    ];

    return (
        <DetailPage
            title={title}
            breadcrumbs={[{ label: t('nav.item.users'), href: '/app/users' }, { label: user.name ?? t('users.fallback') }]}
            eyebrow={eyebrow}
            leading={<RecordAvatar initials={initialsOf(title)} />}
            badges={<Badge tone={user.login_enabled ? 'success' : 'neutral'}>{user.login_enabled ? t('users.login_enabled') : t('users.no_login')}</Badge>}
            actions={(
                <>
                    {canOffboard && <Button asChild variant="outline"><Link href={`/app/users/${user.id}/offboard`}><UserMinus className="h-4 w-4" />{t('users.offboarding')}</Link></Button>}
                    {can('users.edit') && canManage && <Button asChild><Link href={`/app/users/${user.id}/edit`}>{t('common.edit')}</Link></Button>}
                    {can('users.delete') && canManage && (
                        <DeleteAction label={t('common.delete')} confirmTitle={t('users.delete_this')} url={`/app/users/${user.id}`}
                            onError={(errors) => notify.error(errors.user ?? t('users.delete_failed'))} />
                    )}
                </>
            )}
            tabs={tabs}
            listLabel={t('users.sections')}
        />
    );
}

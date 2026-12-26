import { Link, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { PageCard } from '@/components/page/page-card';
import { IconTile, PageHead } from '@/components/page/page-head';
import { statusTypeTone } from '@/components/assets/status-badge';
import { useCan } from '@/hooks/use-can';
import { useNavEntry } from '@/hooks/use-nav-entry';
import {
    Button, Card, CardContent, CardHeader, CardTitle, EmptyState, MeterList, StatTile,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow, cn,
} from '@noix-dev/brix-react';
import { t } from '@/lib/i18n';

// Don't hijack clicks that land on the row's own links.
const isInteractive = (target: EventTarget | null): boolean => target instanceof Element && !!target.closest('a, button');

function openRow(href: string, newTab: boolean, e: React.MouseEvent): void {
    if (isInteractive(e.target)) return;
    if (newTab || e.metaKey || e.ctrlKey) { window.open(href, '_blank', 'noopener'); return; }
    router.visit(href);
}

interface Doc { id: string; title: string; category_label: string | null; attached_to: string; uploaded_by: string | null; created_at: string | null; url: string; }
interface OpenMaintenance { id: string; title: string; type_label: string; model: string | null; serial: string | null; start_date: string; days_open: number | null; asset_url: string | null; }
interface Warranty { id: string; assignee: string | null; model: string | null; serial: string | null; warranty_end: string | null; days_left: number | null; asset_url: string; }

// Each group of widgets is only sent when the user may see it: the asset
// widgets need assets.view, the maintenances panel needs maintenances.view.
interface Props {
    stats?: { assets: number };
    /** Counts per due case, keyed audit_due / audit_overdue / checkin_due / checkin_overdue. */
    due?: Record<'audit_due' | 'audit_overdue' | 'checkin_due' | 'checkin_overdue', number>;
    warranty?: { expired: number; soon_30: number; soon_90: number };
    latestDocuments?: Doc[];
    openMaintenances?: OpenMaintenance[];
    warrantyExpiring?: Warranty[];
    assetsByStatus?: { id: string; name: string; type: string; count: number }[];
}

/** The coloured edge of a due tile; none while nothing is due. */
const dueEdge = (kind: 'overdue' | 'due', count: number) => count > 0
    ? { 'data-due': kind, className: kind === 'overdue' ? 'shadow-[inset_3px_0_0_var(--destructive)]' : 'shadow-[inset_3px_0_0_var(--warning)]' }
    : {};

const dueHref = (key: string) => `/app/assets?filter[due]=${key}`;

/** A panel of the dashboard: a card that is a region named by its title. */
function Panel({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <Card region>
            <CardHeader><CardTitle as="h2">{title}</CardTitle></CardHeader>
            <CardContent>{children}</CardContent>
        </Card>
    );
}

const Empty = ({ children }: { children: React.ReactNode }) => <p className="text-sm text-muted-foreground">{children}</p>;

export default function Dashboard({ stats, due, warranty, latestDocuments, openMaintenances, warrantyExpiring, assetsByStatus }: Props) {
    const can = useCan();
    const entry = useNavEntry();
    const hasBlocks = !!(assetsByStatus || warrantyExpiring || openMaintenances || latestDocuments);
    const nothing = !stats && !due && !warranty && !latestDocuments && !openMaintenances && !warrantyExpiring && !assetsByStatus;

    return (
        <AppLayout title={t('dashboard.title')} breadcrumbs={[{ label: t('dashboard.title') }]}>
            <PageCard>
                <PageHead
                    title={t('dashboard.title')}
                    leading={entry ? <IconTile icon={entry.item.icon} /> : undefined}
                    eyebrow={entry ? { label: entry.group.label } : undefined}
                    actions={<>
                        {can('assets.view') && can('assets.audit') && (
                            <Button variant="outline" asChild><Link href="/app/assets/audit">{t('dashboard.start_audit')}</Link></Button>
                        )}
                        {can('handovers.create') && (
                            <Button asChild><Link href="/app/handovers/create">{t('dashboard.issue_asset')}</Link></Button>
                        )}
                    </>}
                />
            </PageCard>

            {nothing && <EmptyState title={t('dashboard.nothing')} description={t('dashboard.nothing_description')} />}

            {(stats || warranty || due) && (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {stats && <StatTile label={t('dashboard.assets')} value={stats.assets} />}
                    {warranty && <StatTile label={t('dashboard.warranty_expired')} value={warranty.expired} state={{ label: t('dashboard.state_expired'), tone: 'danger' }} valueTone />}
                    {warranty && <StatTile label={t('dashboard.expiring', { days: 30 })} value={warranty.soon_30} state={{ label: t('dashboard.state_soon'), tone: 'warning' }} valueTone />}
                    {warranty && <StatTile label={t('dashboard.expiring', { days: 90 })} value={warranty.soon_90} state={{ label: t('dashboard.state_upcoming'), tone: 'info' }} valueTone />}
                    {due && <StatTile label={t('dashboard.checkins_overdue')} value={due.checkin_overdue} to={dueHref('checkin_overdue')} state={{ label: t('dashboard.state_overdue'), tone: 'danger' }} valueTone {...dueEdge('overdue', due.checkin_overdue)} />}
                    {due && <StatTile label={t('dashboard.checkins_due')} value={due.checkin_due} to={dueHref('checkin_due')} state={{ label: t('dashboard.state_due'), tone: 'warning' }} valueTone {...dueEdge('due', due.checkin_due)} />}
                    {due && <StatTile label={t('dashboard.audits_overdue')} value={due.audit_overdue} to={dueHref('audit_overdue')} state={{ label: t('dashboard.state_overdue'), tone: 'danger' }} valueTone {...dueEdge('overdue', due.audit_overdue)} />}
                    {due && <StatTile label={t('dashboard.audits_due')} value={due.audit_due} to={dueHref('audit_due')} state={{ label: t('dashboard.state_due'), tone: 'warning' }} valueTone {...dueEdge('due', due.audit_due)} />}
                </div>
            )}

            {hasBlocks && <div className="grid gap-4 lg:grid-cols-2">
                {assetsByStatus && <Panel title={t('dashboard.assets_by_status')}>
                    {assetsByStatus.length === 0 ? <Empty>{t('dashboard.no_assets_by_status')}</Empty> : (
                        <MeterList
                            items={assetsByStatus.map((s) => ({ id: s.id, label: s.name, value: s.count, tone: statusTypeTone(s.type) }))}
                            readout="both"
                        />
                    )}
                </Panel>}

                {warrantyExpiring && <Panel title={t('dashboard.warranty_expiring')}>
                    {warrantyExpiring.length === 0 ? <Empty>{t('dashboard.no_expirations')}</Empty> : (
                        <Table>
                            <TableHeader><TableRow><TableHead>{t('dashboard.warranty_assigned_to')}</TableHead><TableHead>{t('dashboard.warranty_model')}</TableHead><TableHead>{t('dashboard.warranty_end')}</TableHead><TableHead>{t('dashboard.warranty_days_left')}</TableHead></TableRow></TableHeader>
                            <TableBody>
                                {warrantyExpiring.map((w) => (
                                    <TableRow key={w.id} className="cursor-pointer" onClick={(e) => openRow(w.asset_url, false, e)}>
                                        <TableCell><a href={w.asset_url} className="hover:underline">{w.assignee ?? '—'}</a></TableCell>
                                        <TableCell>{w.model ?? '—'}</TableCell>
                                        <TableCell>{w.warranty_end ?? '—'}</TableCell>
                                        <TableCell className={cn(w.days_left !== null && w.days_left < 0 && 'text-destructive')}>{w.days_left ?? '—'}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </Panel>}

                {openMaintenances && <Panel title={t('dashboard.open_maintenances')}>
                    {openMaintenances.length === 0 ? <Empty>{t('dashboard.no_open_maintenances')}</Empty> : (
                        <Table>
                            <TableHeader><TableRow><TableHead>{t('dashboard.maint_title')}</TableHead><TableHead>{t('dashboard.maint_type')}</TableHead><TableHead>{t('dashboard.maint_model')}</TableHead><TableHead>{t('dashboard.maint_serial')}</TableHead><TableHead>{t('dashboard.maint_days_open')}</TableHead></TableRow></TableHeader>
                            <TableBody>
                                {openMaintenances.map((i) => (
                                    <TableRow key={i.id} className={cn(i.asset_url && 'cursor-pointer')} onClick={i.asset_url ? (e) => openRow(i.asset_url!, false, e) : undefined}>
                                        <TableCell>{i.asset_url ? <a href={i.asset_url} className="hover:underline">{i.title}</a> : i.title}</TableCell>
                                        <TableCell>{i.type_label}</TableCell>
                                        <TableCell>{i.model ?? '—'}</TableCell>
                                        <TableCell>{i.serial ?? '—'}</TableCell>
                                        <TableCell>{i.days_open ?? '—'}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </Panel>}

                {latestDocuments && <Panel title={t('dashboard.latest_documents')}>
                    {latestDocuments.length === 0 ? <Empty>{t('dashboard.no_documents')}</Empty> : (
                        <Table>
                            <TableHeader><TableRow><TableHead>{t('dashboard.doc_title')}</TableHead><TableHead>{t('dashboard.doc_category')}</TableHead><TableHead>{t('dashboard.doc_attached_to')}</TableHead><TableHead>{t('dashboard.doc_uploaded_by')}</TableHead></TableRow></TableHeader>
                            <TableBody>
                                {latestDocuments.map((d) => (
                                    <TableRow key={d.id} className="cursor-pointer" onClick={(e) => openRow(d.url, true, e)}>
                                        <TableCell><a href={d.url} target="_blank" rel="noreferrer" className="hover:underline">{d.title}</a></TableCell>
                                        <TableCell>{d.category_label ?? '—'}</TableCell>
                                        <TableCell>{d.attached_to ?? '—'}</TableCell>
                                        <TableCell>{d.uploaded_by ?? '—'}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </Panel>}
            </div>}
        </AppLayout>
    );
}

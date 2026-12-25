import { Link } from '@inertiajs/react';
import { useId } from 'react';
import { PlainPage } from '@/components/page/plain-page';
import {
    Badge, Button, EmptyState,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow, type StateTone,
} from '@noix-dev/brix-react';
import { t } from '@/lib/i18n';

type Acceptance = 'pending' | 'accepted' | 'declined';
interface AssetRow { id: string; name: string | null; asset_tag: string | null; model: string | null; serial: string | null; checked_out_at: string | null; acceptance: Acceptance | null; href: string | null }
interface LicenseRow { name: string; checked_out_at: string | null; href: string | null }
interface QtyRow { name: string; qty: number; checked_out_at: string | null; href: string | null }
interface Pending { id: string; item_name: string; sent_at: string | null }
interface Props {
    assets: AssetRow[];
    licenses: LicenseRow[];
    accessories: QtyRow[];
    consumables: QtyRow[];
    pendingAcceptances: Pending[];
}

const acceptanceBadge = (a: Acceptance): { label: string; tone: StateTone } => ({
    pending: { label: t('acceptance.status.pending'), tone: 'warning' as const },
    accepted: { label: t('acceptance.status.accepted'), tone: 'success' as const },
    declined: { label: t('acceptance.status.declined'), tone: 'danger' as const },
})[a];

function Name({ name, href }: { name: string | null; href: string | null }) {
    if (!name) return <span className="text-muted-foreground">-</span>;
    return href ? <Link href={href} className="font-medium hover:underline">{name}</Link> : <span className="font-medium">{name}</span>;
}

const dash = (v: string | null | undefined) => v || '-';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
    const headingId = useId();
    return (
        <section aria-labelledby={headingId} className="px-4 pb-4">
            <h2 id={headingId} className="text-brand-ink mb-2 text-[10.5px] font-bold tracking-[0.08em] uppercase">{title}</h2>
            {children}
        </section>
    );
}

export default function MyItems({ assets = [], licenses = [], accessories = [], consumables = [], pendingAcceptances = [] }: Props) {
    const empty = !assets.length && !licenses.length && !accessories.length && !consumables.length;

    return (
        <PlainPage title={t('my_items.title')} breadcrumbs={[{ label: t('my_items.title') }]}>
            <div className="space-y-6">
                {pendingAcceptances.length > 0 && (
                    <Section title={t('my_items.pending_acceptances')}>
                        <ul className="divide-y divide-border">
                            {pendingAcceptances.map((p) => (
                                <li key={p.id} className="flex items-center justify-between py-2">
                                    <span>{p.item_name}{p.sent_at && <span className="ml-2 text-sm text-muted-foreground">{t('my_items.sent', { date: p.sent_at })}</span>}</span>
                                    <Button asChild size="sm"><Link href={`/app/my-items/acceptances/${p.id}`}>{t('my_items.review')}</Link></Button>
                                </li>
                            ))}
                        </ul>
                    </Section>
                )}

                {assets.length > 0 && (
                    <Section title={t('my_items.assets')}>
                        <Table>
                            <TableHeader><TableRow>
                                <TableHead>{t('my_items.name')}</TableHead><TableHead>{t('my_items.asset_tag')}</TableHead><TableHead>{t('my_items.model')}</TableHead><TableHead>{t('my_items.serial')}</TableHead><TableHead>{t('my_items.since')}</TableHead><TableHead>{t('my_items.acceptance')}</TableHead>
                            </TableRow></TableHeader>
                            <TableBody>
                                {assets.map((a) => (
                                    <TableRow key={a.id}>
                                        <TableCell><Name name={a.name ?? a.asset_tag} href={a.href} /></TableCell>
                                        <TableCell>{dash(a.asset_tag)}</TableCell>
                                        <TableCell>{dash(a.model)}</TableCell>
                                        <TableCell>{dash(a.serial)}</TableCell>
                                        <TableCell>{dash(a.checked_out_at)}</TableCell>
                                        <TableCell>{a.acceptance ? <Badge tone={acceptanceBadge(a.acceptance).tone} dot>{acceptanceBadge(a.acceptance).label}</Badge> : '-'}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </Section>
                )}

                {licenses.length > 0 && (
                    <Section title={t('my_items.licenses')}>
                        <Table>
                            <TableHeader><TableRow><TableHead>{t('my_items.name')}</TableHead><TableHead>{t('my_items.since')}</TableHead></TableRow></TableHeader>
                            <TableBody>
                                {licenses.map((l, i) => (
                                    <TableRow key={i}><TableCell><Name name={l.name} href={l.href} /></TableCell><TableCell>{dash(l.checked_out_at)}</TableCell></TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </Section>
                )}

                {accessories.length > 0 && <QtySection title={t('my_items.accessories')} rows={accessories} />}
                {consumables.length > 0 && <QtySection title={t('my_items.consumables')} rows={consumables} />}

                {empty && <div className="px-4 pb-4"><EmptyState title={t('my_items.empty')} description={t('my_items.empty_description')} /></div>}
            </div>
        </PlainPage>
    );
}

function QtySection({ title, rows }: { title: string; rows: QtyRow[] }) {
    return (
        <Section title={title}>
            <Table>
                <TableHeader><TableRow><TableHead>{t('my_items.name')}</TableHead><TableHead>{t('my_items.qty')}</TableHead><TableHead>{t('my_items.since')}</TableHead></TableRow></TableHeader>
                <TableBody>
                    {rows.map((r, i) => (
                        <TableRow key={i}><TableCell><Name name={r.name} href={r.href} /></TableCell><TableCell>{r.qty}</TableCell><TableCell>{dash(r.checked_out_at)}</TableCell></TableRow>
                    ))}
                </TableBody>
            </Table>
        </Section>
    );
}

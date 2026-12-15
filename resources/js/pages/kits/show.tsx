import { Link } from '@inertiajs/react';
import { PackageCheck } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import {
    Badge, Button, Card, CardContent, CardHeader, CardTitle, DescriptionList, DetailLayout, EmptyState,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow, type DescriptionItem,
} from '@noix-dev/brix-react';
import { useCan } from '@/hooks/use-can';
import { lineTypes, type LineType } from './kit-form';
import { t } from '@/lib/i18n';

interface Line {
    id: string;
    type: LineType | null;
    item_id: string;
    name: string | null;
    qty: number;
    available: boolean;
    url: string | null;
}

interface Props {
    kit: { id: string; name: string; notes: string | null };
    lines: Line[];
}

export default function ShowKit({ kit, lines }: Props) {
    const can = useCan();
    const typeLabel = (type: LineType | null) => lineTypes().find((o) => o.value === type)?.label ?? '—';

    const facts: (DescriptionItem & { node?: React.ReactNode })[] = [
        { label: t('kits.lines'), value: lines.length },
        ...(kit.notes ? [{ label: t('common.notes'), value: kit.notes, node: <span className="min-w-0 break-words whitespace-pre-line">{kit.notes}</span> }] : []),
    ];

    return (
        <AppLayout
            title={kit.name}
            breadcrumbs={[{ label: t('nav.item.kits'), href: '/app/kits' }, { label: kit.name }]}
            actions={(
                <>
                    {can('kits.checkout') && (
                        <Button asChild variant="outline"><Link href={`/app/kits/${kit.id}/checkout`}><PackageCheck className="h-4 w-4" /> {t('kits.checkout')}</Link></Button>
                    )}
                    {can('kits.edit') && <Button asChild><Link href={`/app/kits/${kit.id}/edit`}>{t('common.edit')}</Link></Button>}
                </>
            )}
        >
            <DetailLayout nav={(
                <Card>
                    <CardContent>
                        <DescriptionList items={facts} columns={1} value={(item) => (item as (typeof facts)[number]).node} />
                    </CardContent>
                </Card>
            )}>
                <Card>
                    <CardHeader><CardTitle>{t('kits.contents')}</CardTitle></CardHeader>
                    <CardContent>
                        {lines.length === 0 ? (
                            <EmptyState size="block" title={t('kits.empty')} />
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow><TableHead>{t('common.type')}</TableHead><TableHead>{t('common.item')}</TableHead><TableHead>{t('common.quantity')}</TableHead><TableHead>{t('common.status')}</TableHead></TableRow>
                                </TableHeader>
                                <TableBody>
                                    {lines.map((l) => (
                                        <TableRow key={l.id}>
                                            <TableCell>{typeLabel(l.type)}</TableCell>
                                            <TableCell>{l.url ? <Link href={l.url} className="hover:underline">{l.name}</Link> : (l.name ?? '—')}</TableCell>
                                            <TableCell>{l.qty}</TableCell>
                                            <TableCell>
                                                <Badge tone={l.available ? 'success' : 'danger'}>{l.available ? t('kits.available') : t('common.deleted')}</Badge>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        )}
                    </CardContent>
                </Card>
            </DetailLayout>
        </AppLayout>
    );
}

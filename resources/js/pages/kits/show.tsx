import { Link } from '@inertiajs/react';
import { PackageCheck } from 'lucide-react';
import {
    Badge, Button, DescriptionList, EmptyState, RecordAvatar,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@noix-dev/brix-react';
import { DetailPage, StatusBand, type DetailTab } from '@/components/page/detail-page';
import { DeleteAction } from '@/components/page/delete-action';
import { useCan } from '@/hooks/use-can';
import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { initialsOf } from '@/lib/text';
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
    const eyebrow = useRecordEyebrow();
    const typeLabel = (type: LineType | null) => lineTypes().find((o) => o.value === type)?.label ?? '—';
    const missing = lines.filter((l) => !l.available).length;

    const state = lines.length === 0
        ? t('kits.empty')
        : missing === 0
            ? t('kits.band.ready', { count: lines.length })
            : t('kits.band.missing', { missing, count: lines.length });

    const overview = (
        <div className="space-y-5">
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
            {kit.notes && (
                <DescriptionList items={[
                    { label: t('common.notes'), value: kit.notes },
                ]} value={() => <span className="min-w-0 break-words whitespace-pre-line">{kit.notes}</span>} />
            )}
        </div>
    );

    const tabs: DetailTab[] = [{ value: 'overview', label: t('detail.overview'), panel: overview }];

    return (
        <DetailPage
            title={kit.name}
            breadcrumbs={[{ label: t('nav.item.kits'), href: '/app/kits' }, { label: kit.name }]}
            eyebrow={eyebrow}
            leading={<RecordAvatar initials={initialsOf(kit.name)} />}
            actions={(
                <>
                    {can('kits.edit') && <Button asChild><Link href={`/app/kits/${kit.id}/edit`}>{t('common.edit')}</Link></Button>}
                    {can('kits.delete') && <DeleteAction label={t('common.delete')} confirmTitle={t('kits.delete_title', { name: kit.name })} url={`/app/kits/${kit.id}`} />}
                </>
            )}
            band={(
                <StatusBand actions={can('kits.checkout') && lines.length > 0 ? (
                    <Button asChild variant="outline"><Link href={`/app/kits/${kit.id}/checkout`}><PackageCheck className="h-4 w-4" /> {t('kits.checkout')}</Link></Button>
                ) : undefined}>
                    {state}
                </StatusBand>
            )}
            tabs={tabs}
            listLabel={t('kits.contents')}
        />
    );
}

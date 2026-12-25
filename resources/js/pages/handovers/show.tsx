import { Badge, Button, RecordAvatar, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@noix-dev/brix-react';
import { DetailPage, type DetailTab } from '@/components/page/detail-page';
import { FactGrid, FactGroup } from '@/components/page/fact-group';
import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { initialsOf } from '@/lib/text';
import { t } from '@/lib/i18n';

interface HandoverDetail {
    id: string; type_label: string | null; recipient_name: string; recipient_email: string | null;
    recipient_kind_label: string | null; accessories: string | null; condition_notes: string | null;
    terms_text: string; created_by_name: string | null; signed_at: string | null;
    pdf_ready: boolean; pdf_url: string | null;
}
interface AssetRow { id: string; label: string; state_from: string | null; state_to: string | null; }

/** Free text: drawn wrapped and in full, not cut to one line. */
const longText = (value: string | null) => (value
    ? <span className="min-w-0 break-words whitespace-pre-line">{value}</span>
    : undefined);

export default function HandoverShow({ handover, assets }: { handover: HandoverDetail; assets: AssetRow[] }) {
    const eyebrow = useRecordEyebrow();

    const overview = (
        <FactGrid>
            <FactGroup title={t('common.recipient')} items={[
                {
                    label: t('common.recipient'),
                    value: handover.recipient_kind_label ? `${handover.recipient_name} (${handover.recipient_kind_label})` : handover.recipient_name,
                },
                { label: t('form.email'), value: handover.recipient_email },
                { label: t('handover.page.signed'), value: handover.signed_at },
                { label: t('handover.page.created_by'), value: handover.created_by_name },
            ]} />
            <FactGroup title={t('common.details')} items={[
                { label: t('handover.form.accessories'), value: handover.accessories, node: longText(handover.accessories) },
                { label: t('handover.page.condition'), value: handover.condition_notes, node: longText(handover.condition_notes) },
            ]} />
        </FactGrid>
    );

    const assetTable = (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>{t('common.asset')}</TableHead>
                    <TableHead>{t('handover.page.status_before')}</TableHead>
                    <TableHead>{t('handover.page.status_after')}</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {assets.map((a) => (
                    <TableRow key={a.id}>
                        <TableCell>{a.label}</TableCell>
                        <TableCell>{a.state_from ?? '—'}</TableCell>
                        <TableCell>{a.state_to ?? '—'}</TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    );

    const tabs: DetailTab[] = [
        { value: 'overview', label: t('detail.overview'), panel: overview },
        { value: 'assets', label: t('common.assets'), count: assets.length, panel: assetTable },
    ];

    return (
        <DetailPage
            title={handover.recipient_name}
            breadcrumbs={[{ label: t('nav.item.handovers'), href: '/app/handovers' }, { label: handover.recipient_name }]}
            eyebrow={eyebrow}
            leading={<RecordAvatar initials={initialsOf(handover.recipient_name)} />}
            badges={handover.type_label ? <Badge>{handover.type_label}</Badge> : undefined}
            actions={handover.pdf_ready && handover.pdf_url
                ? <Button asChild><a href={handover.pdf_url}>{t('handover.page.download_pdf')}</a></Button>
                : <span className="text-sm text-muted-foreground">{t('handover.page.pdf_generating')}</span>}
            tabs={tabs}
            listLabel={t('handover.resource.label')}
        />
    );
}

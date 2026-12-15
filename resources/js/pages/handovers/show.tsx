import {
    Badge, Button, Card, CardContent, CardHeader, CardTitle, DescriptionList,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@noix-dev/brix-react';
import AppLayout from '@/layouts/app-layout';
import { t } from '@/lib/i18n';

interface HandoverDetail {
    id: string; type_label: string | null; recipient_name: string; recipient_email: string | null;
    recipient_kind_label: string | null; accessories: string | null; condition_notes: string | null;
    terms_text: string; created_by_name: string | null; signed_at: string | null;
    pdf_ready: boolean; pdf_url: string | null;
}
interface AssetRow { id: string; label: string; state_from: string | null; state_to: string | null; }

export default function HandoverShow({ handover, assets }: { handover: HandoverDetail; assets: AssetRow[] }) {
    return (
        <AppLayout
            title={t('handover.resource.label')}
            breadcrumbs={[{ label: t('nav.item.handovers'), href: '/app/handovers' }, { label: handover.recipient_name }]}
            badges={handover.type_label ? <Badge>{handover.type_label}</Badge> : undefined}
            actions={handover.pdf_ready && handover.pdf_url
                ? <Button asChild><a href={handover.pdf_url}>{t('handover.page.download_pdf')}</a></Button>
                : <span className="text-sm text-muted-foreground">{t('handover.page.pdf_generating')}</span>}
        >
            <div className="grid gap-4 md:grid-cols-2">
                <Card>
                    <CardHeader><CardTitle>{t('common.recipient')}</CardTitle></CardHeader>
                    <CardContent>
                        <DescriptionList items={[
                            {
                                label: t('common.recipient'),
                                value: handover.recipient_kind_label ? `${handover.recipient_name} (${handover.recipient_kind_label})` : handover.recipient_name,
                            },
                            { label: t('form.email'), value: handover.recipient_email },
                            { label: t('handover.page.signed'), value: handover.signed_at },
                            { label: t('handover.page.created_by'), value: handover.created_by_name },
                        ]} />
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader><CardTitle>{t('common.details')}</CardTitle></CardHeader>
                    <CardContent>
                        {/* Free text: drawn wrapped and in full, not cut to one line. */}
                        <DescriptionList
                            items={[
                                { label: t('handover.form.accessories'), value: handover.accessories },
                                { label: t('handover.page.condition'), value: handover.condition_notes },
                            ]}
                            value={(item) => (typeof item.value === 'string' && item.value !== ''
                                ? <span className="min-w-0 break-words whitespace-pre-line">{item.value}</span> : undefined)} />
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader><CardTitle>{t('common.assets')}</CardTitle></CardHeader>
                <CardContent>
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
                </CardContent>
            </Card>
        </AppLayout>
    );
}

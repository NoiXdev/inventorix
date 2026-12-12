import {
    Badge, Button, Card, CardContent, CardHeader, CardTitle, DescriptionList,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@noix-dev/brix-react';
import AppLayout from '@/layouts/app-layout';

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
            title="Handover"
            breadcrumbs={[{ label: 'Handovers', href: '/app/handovers' }, { label: handover.recipient_name }]}
            badges={handover.type_label ? <Badge>{handover.type_label}</Badge> : undefined}
            actions={handover.pdf_ready && handover.pdf_url
                ? <Button asChild><a href={handover.pdf_url}>Download PDF</a></Button>
                : <span className="text-sm text-muted-foreground">PDF is generating…</span>}
        >
            <div className="grid gap-4 md:grid-cols-2">
                <Card>
                    <CardHeader><CardTitle>Recipient</CardTitle></CardHeader>
                    <CardContent>
                        <DescriptionList items={[
                            {
                                label: 'Recipient',
                                value: handover.recipient_kind_label ? `${handover.recipient_name} (${handover.recipient_kind_label})` : handover.recipient_name,
                            },
                            { label: 'Email', value: handover.recipient_email },
                            { label: 'Signed', value: handover.signed_at },
                            { label: 'Created by', value: handover.created_by_name },
                        ]} />
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader><CardTitle>Details</CardTitle></CardHeader>
                    <CardContent>
                        {/* Free text: drawn wrapped and in full, not cut to one line. */}
                        <DescriptionList
                            items={[
                                { label: 'Accessories', value: handover.accessories },
                                { label: 'Condition', value: handover.condition_notes },
                            ]}
                            value={(item) => (typeof item.value === 'string' && item.value !== ''
                                ? <span className="min-w-0 break-words whitespace-pre-line">{item.value}</span> : undefined)} />
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader><CardTitle>Assets</CardTitle></CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Asset</TableHead>
                                <TableHead>Status before</TableHead>
                                <TableHead>Status after</TableHead>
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

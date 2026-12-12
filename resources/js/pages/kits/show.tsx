import { Link } from '@inertiajs/react';
import { PackageCheck } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import {
    Badge, Button, Card, CardContent, CardHeader, CardTitle, DescriptionList, DetailLayout, EmptyState,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow, type DescriptionItem,
} from '@noix-dev/brix-react';
import { useCan } from '@/hooks/use-can';
import { LINE_TYPES, type LineType } from './kit-form';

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
    const typeLabel = (type: LineType | null) => LINE_TYPES.find((t) => t.value === type)?.label ?? '—';

    const facts: (DescriptionItem & { node?: React.ReactNode })[] = [
        { label: 'Lines', value: lines.length },
        ...(kit.notes ? [{ label: 'Notes', value: kit.notes, node: <span className="min-w-0 break-words whitespace-pre-line">{kit.notes}</span> }] : []),
    ];

    return (
        <AppLayout
            title={kit.name}
            breadcrumbs={[{ label: 'Kits', href: '/app/kits' }, { label: kit.name }]}
            actions={(
                <>
                    {can('kits.checkout') && (
                        <Button asChild variant="outline"><Link href={`/app/kits/${kit.id}/checkout`}><PackageCheck className="h-4 w-4" /> Check out</Link></Button>
                    )}
                    {can('kits.edit') && <Button asChild><Link href={`/app/kits/${kit.id}/edit`}>Edit</Link></Button>}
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
                    <CardHeader><CardTitle>Contents</CardTitle></CardHeader>
                    <CardContent>
                        {lines.length === 0 ? (
                            <EmptyState size="block" title="The kit is empty." />
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow><TableHead>Type</TableHead><TableHead>Item</TableHead><TableHead>Quantity</TableHead><TableHead>Status</TableHead></TableRow>
                                </TableHeader>
                                <TableBody>
                                    {lines.map((l) => (
                                        <TableRow key={l.id}>
                                            <TableCell>{typeLabel(l.type)}</TableCell>
                                            <TableCell>{l.url ? <Link href={l.url} className="hover:underline">{l.name}</Link> : (l.name ?? '—')}</TableCell>
                                            <TableCell>{l.qty}</TableCell>
                                            <TableCell>
                                                <Badge tone={l.available ? 'success' : 'danger'}>{l.available ? 'Available' : 'Deleted'}</Badge>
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

import { useRef, useState } from 'react';
import { Link } from '@inertiajs/react';
import axios from 'axios';
import { CheckCircle2, ScanLine, XCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label } from '@noix-dev/brix-react';
import AppLayout from '@/layouts/app-layout';
import { ComboboxField } from '@/components/form/combobox-field';
import { DateField } from '@/components/form/date-field';
import { TextareaField } from '@/components/form/textarea-field';
import { t, tc } from '@/lib/i18n';

type Option = { value: string; label: string };

interface Props {
    locationOptions: Option[];
    /** Proposed next audit date (today + audit interval). */
    nextAuditDate: string | null;
}

export interface AuditScanResult {
    key: number;
    code: string;
    ok: boolean;
    message: string;
    asset?: { id: string; name: string; asset_tag: string | null; location: string | null; next_audit_date: string | null };
}

/**
 * Inventory by scanning (Snipe-IT's quick scan audit): every scanned asset tag
 * or serial is audited at once with the location, next audit and note set here.
 */
export default function AuditScan({ locationOptions, nextAuditDate }: Props) {
    const [locationId, setLocationId] = useState('');
    const [nextAudit, setNextAudit] = useState(nextAuditDate ?? '');
    const [note, setNote] = useState('');
    const [code, setCode] = useState('');
    const [pending, setPending] = useState(0);
    const [results, setResults] = useState<AuditScanResult[]>([]);
    const counter = useRef(0);
    const inputRef = useRef<HTMLInputElement>(null);
    // A scanner keeps typing while a request runs: codes wait here and are
    // sent one after another, so none is lost.
    const queue = useRef<string[]>([]);
    const running = useRef(false);
    const fields = useRef({ locationId, nextAudit, note });
    fields.current = { locationId, nextAudit, note };

    const auditOne = async (value: string) => {
        const key = ++counter.current;
        const { locationId: location_id, nextAudit: next_audit_date, note: currentNote } = fields.current;
        try {
            const { data } = await axios.post('/app/assets/audit/scan', {
                code: value, location_id, next_audit_date, note: currentNote,
            });
            setResults((r) => [{ key, code: value, ok: true, message: t('assets.audit.audited'), asset: data }, ...r]);
        } catch (e) {
            const message = axios.isAxiosError(e)
                ? (e.response?.data?.message as string | undefined) ?? t('assets.audit.failed_message')
                : t('assets.audit.failed_message');
            setResults((r) => [{ key, code: value, ok: false, message }, ...r]);
        }
    };

    const drain = async () => {
        if (running.current) return;
        running.current = true;
        while (queue.current.length > 0) {
            const next = queue.current.shift()!;
            await auditOne(next);
            setPending(queue.current.length);
        }
        running.current = false;
    };

    const scan = () => {
        const value = code.trim();
        setCode('');
        inputRef.current?.focus();
        if (value === '') return;
        queue.current.push(value);
        setPending(queue.current.length);
        void drain();
    };

    const audited = results.filter((r) => r.ok).length;

    return (
        <AppLayout title={t('nav.item.audit')} breadcrumbs={[{ label: t('nav.item.assets'), href: '/app/assets' }, { label: t('nav.item.audit') }]}>
            <div className="grid gap-6 lg:grid-cols-[2fr_3fr]">
                <Card className="h-fit">
                    <CardHeader>
                        <CardTitle>{t('assets.audit.for_every')}</CardTitle>
                        <CardDescription>{t('assets.audit.for_every_desc')}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <ComboboxField id="scan_location_id" label={t('assets.audit.seen_at')} nullable options={locationOptions}
                            value={locationId} onChange={setLocationId} />
                        <DateField id="scan_next_audit_date" label={t('assets.field.next_audit')} value={nextAudit} onChange={setNextAudit} />
                        <TextareaField id="scan_note" label={t('common.note')} rows={3} value={note} onChange={setNote} />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>{t('assets.audit.scan')}</CardTitle>
                        <CardDescription>{t('assets.audit.scan_desc')}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="audit_code">{t('assets.audit.code')}</Label>
                            <div className="relative">
                                <ScanLine className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input id="audit_code" ref={inputRef} autoFocus autoComplete="off" className="pl-9" value={code}
                                    onChange={(e) => setCode(e.target.value)}
                                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); scan(); } }} />
                            </div>
                        </div>
                        <p className="text-sm text-muted-foreground">
                            {tc('assets.audit.session_count', audited)}
                            {pending > 0 && ` ${t('assets.audit.waiting', { count: pending })}`}
                        </p>
                        {results.length > 0 && (
                            <ul className="divide-y rounded-md border text-sm" aria-label={t('assets.audit.results')}>
                                {results.map((r) => (
                                    <li key={r.key} className="flex items-start gap-3 px-3 py-2">
                                        {r.ok
                                            ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-label={t('assets.audit.audited')} />
                                            : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-label={t('assets.audit.failed')} />}
                                        <div className="min-w-0 flex-1">
                                            {r.asset
                                                ? <Link href={`/app/assets/${r.asset.id}`} className="font-medium hover:underline">{r.asset.name}</Link>
                                                : <span className="font-medium">{r.code}</span>}
                                            <div className="text-xs text-muted-foreground">
                                                {r.asset
                                                    ? [r.asset.location, r.asset.next_audit_date && t('assets.audit.next_audit', { date: r.asset.next_audit_date })].filter(Boolean).join(' · ') || r.message
                                                    : r.message}
                                            </div>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}

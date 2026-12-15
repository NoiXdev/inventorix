import { Link } from '@inertiajs/react';
import { Card, CardContent, CardHeader, CardTitle, EmptyState } from '@noix-dev/brix-react';
import { t } from '@/lib/i18n';

export interface HeldLicense {
    seat_id: string;
    license_id: string;
    name: string;
    checked_out_at: string | null;
}

/** The license seats a user or an asset holds. */
export function HeldLicenses({ licenses, empty }: { licenses: HeldLicense[]; empty: string }) {
    return (
        <Card>
            <CardHeader><CardTitle>{t('holdings.licenses', { count: licenses.length })}</CardTitle></CardHeader>
            <CardContent>
                {licenses.length === 0 ? (
                    <EmptyState size="block" title={empty} />
                ) : (
                    <ul className="divide-y text-sm">
                        {licenses.map((l) => (
                            <li key={l.seat_id} className="flex items-center justify-between py-2">
                                <Link href={`/app/licenses/${l.license_id}`} className="font-medium hover:underline">{l.name}</Link>
                                <span className="text-xs text-muted-foreground">{l.checked_out_at ? t('holdings.since', { date: l.checked_out_at }) : ''}</span>
                            </li>
                        ))}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
}

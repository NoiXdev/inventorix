import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { LogIn } from 'lucide-react';
import { Button, Card, CardContent, CardHeader, CardTitle, EmptyState } from '@noix-dev/brix-react';
import { ComponentCheckinDialog } from '@/components/components/component-checkin-dialog';
import { useCan } from '@/hooks/use-can';
import { t } from '@/lib/i18n';

export interface InstalledComponent {
    id: string;
    component_id: string;
    name: string;
    serial: string | null;
    qty: number;
    checked_out_at: string | null;
    note: string | null;
}

/** The components installed in an asset, with check-in of some or all of a row's quantity. */
export function InstalledComponents({ components, empty }: { components: InstalledComponent[]; empty: string }) {
    const can = useCan();
    const [checkingIn, setCheckingIn] = useState<InstalledComponent | null>(null);

    return (
        <Card>
            <CardHeader><CardTitle>{t('holdings.components', { count: components.length })}</CardTitle></CardHeader>
            <CardContent>
                {components.length === 0 ? (
                    <EmptyState size="block" title={empty} />
                ) : (
                    <ul className="divide-y text-sm">
                        {components.map((c) => (
                            <li key={c.id} className="flex items-center justify-between gap-2 py-2">
                                <span>
                                    <Link href={`/app/components/${c.component_id}`} className="font-medium hover:underline">{c.name}</Link>
                                    <span className="text-muted-foreground"> ×{c.qty}</span>
                                    {c.serial && <span className="text-muted-foreground"> · {c.serial}</span>}
                                </span>
                                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                                    {c.checked_out_at ? t('holdings.since', { date: c.checked_out_at }) : ''}
                                    {can('components.checkin') && (
                                        <Button size="sm" variant="ghost" onClick={() => setCheckingIn(c)} aria-label={t('components.checkin_name', { name: c.name })}><LogIn className="h-4 w-4" /> {t('assets.checkin')}</Button>
                                    )}
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </CardContent>
            {checkingIn && <ComponentCheckinDialog rowId={checkingIn.id} qty={checkingIn.qty} where={t('components.this_asset')} onClose={() => setCheckingIn(null)} />}
        </Card>
    );
}

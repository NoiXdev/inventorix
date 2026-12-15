import { Link } from '@inertiajs/react';
import { Card, CardContent, CardHeader, CardTitle, EmptyState } from '@noix-dev/brix-react';
import { t } from '@/lib/i18n';

export interface HandedConsumable {
    id: string;
    consumable_id: string;
    name: string;
    qty: number;
    checked_out_at: string | null;
    deleted?: boolean;
}

/** What a user was handed, newest first. */
export function HandedConsumables({ consumables }: { consumables: HandedConsumable[] }) {
    return (
        <Card>
            <CardHeader><CardTitle>{t('holdings.consumables', { count: consumables.reduce((n, c) => n + c.qty, 0) })}</CardTitle></CardHeader>
            <CardContent>
                {consumables.length === 0 ? (
                    <EmptyState size="block" title={t('holdings.no_consumables')} />
                ) : (
                    <ul className="divide-y text-sm">
                        {consumables.map((c) => (
                            <li key={c.id} className="flex items-center justify-between py-2">
                                <span>
                                    {c.deleted
                                        ? <span className="font-medium">{c.name} <span className="text-muted-foreground">{t('stock.deleted_suffix')}</span></span>
                                        : <Link href={`/app/consumables/${c.consumable_id}`} className="font-medium hover:underline">{c.name}</Link>}
                                    {c.qty > 1 && <span className="text-muted-foreground"> ×{c.qty}</span>}
                                </span>
                                <span className="text-xs text-muted-foreground">{c.checked_out_at ?? ''}</span>
                            </li>
                        ))}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
}

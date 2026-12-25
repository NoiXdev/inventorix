import { Link } from '@inertiajs/react';
import { t } from '@/lib/i18n';
import { Banknote, ClipboardCheck, Clock, MapPin, PieChart, ShieldCheck, Users, Wrench, type LucideIcon } from 'lucide-react';
import { PlainPage } from '@/components/page/plain-page';

const ICONS: Record<string, LucideIcon> = {
    Users, ShieldCheck, MapPin, Banknote, PieChart, Wrench, Clock, ClipboardCheck,
};

interface Report { key: string; label: string; description: string; icon: string }

export default function ReportsIndex({ reports }: { reports: Report[] }) {
    return (
        <PlainPage title={t('nav.item.reports')} breadcrumbs={[{ label: t('nav.item.reports') }]}>
            <div className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
                {reports.map((r) => {
                    const Icon = ICONS[r.icon] ?? PieChart;
                    return (
                        <Link key={r.key} href={`/app/reports/${r.key}`} className="border-border hover:border-primary block rounded-lg border p-4 transition-colors">
                            <span className="flex items-center gap-3">
                                <Icon className="text-muted-foreground h-5 w-5" />
                                <span className="text-base font-semibold">{r.label}</span>
                            </span>
                            <span className="text-muted-foreground mt-2 block text-sm">{r.description}</span>
                        </Link>
                    );
                })}
            </div>
        </PlainPage>
    );
}

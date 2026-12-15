import { useState } from 'react';
import { Checkbox, Input } from '@noix-dev/brix-react';
import { t } from '@/lib/i18n';

export interface AssetOption { value: string; label: string; status_id: string | null; }

interface Props { options: AssetOption[]; selected: string[]; onChange: (ids: string[]) => void; }

export function AssetPicker({ options, selected, onChange }: Props) {
    const [q, setQ] = useState('');
    const shown = options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase()));

    const toggle = (id: string) =>
        onChange(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]);

    return (
        <div className="space-y-2">
            <Input placeholder={t('handover.page.filter_placeholder')} aria-label={t('handover.page.filter_assets')} value={q} onValueChange={setQ} />
            <div className="max-h-64 space-y-1 overflow-y-auto rounded-md border p-2">
                {shown.length === 0 && <p className="p-2 text-sm text-muted-foreground">{t('handover.page.no_eligible')}</p>}
                {shown.map((o) => (
                    <label key={o.value} htmlFor={`asset-${o.value}`} className="flex items-center gap-2 rounded px-2 py-1 text-sm hover:bg-accent">
                        <Checkbox id={`asset-${o.value}`} value={selected.includes(o.value)} onValueChange={() => toggle(o.value)} />
                        <span>{o.label}</span>
                    </label>
                ))}
            </div>
        </div>
    );
}

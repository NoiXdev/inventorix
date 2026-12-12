import { useState } from 'react';
import { ScanLine } from 'lucide-react';
import { Button, Input } from '@noix-dev/brix-react';
import { AppearanceControl } from '@/components/appearance-control';
import { UserMenu } from '@/components/user-menu';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { useCan } from '@/hooks/use-can';
import { ScanDialog } from '@/components/scan/scan-dialog';
import type { BreadcrumbItem } from '@/types';

export function AppTopbar({ breadcrumbs = [] }: { breadcrumbs?: BreadcrumbItem[] }) {
    const [scanOpen, setScanOpen] = useState(false);
    const can = useCan();

    return (
        <header className="flex h-14 items-center gap-4 border-b bg-card px-4">
            <span className="w-[184px] shrink-0 font-semibold max-md:w-auto">Inventorix</span>
            <div className="min-w-0 flex-1"><Breadcrumbs items={breadcrumbs} /></div>
            <Input placeholder="Search…" aria-label="Search" className="hidden w-64 lg:block" disabled />
            {can('assets.view') && (
                <>
                    <Button variant="ghost" size="icon" onClick={() => setScanOpen(true)} aria-label="Scan QR" tooltip>
                        <ScanLine />
                    </Button>
                    <ScanDialog open={scanOpen} onClose={() => setScanOpen(false)} />
                </>
            )}
            <AppearanceControl />
            <UserMenu />
        </header>
    );
}

import { Link } from '@inertiajs/react';
import { Button, Tabs } from '@noix-dev/brix-react';
import AppLayout from '@/layouts/app-layout';
import { GeneralTab } from './tabs/general-tab';
import { MailTab } from './tabs/mail-tab';
import { StorageTab } from './tabs/storage-tab';
import { WarrantyTab } from './tabs/warranty-tab';
import { AuthTab } from './tabs/auth-tab';
import { AlertsTab, type AlertValues } from './tabs/alerts-tab';

interface Props {
    t: any;
    options: { mailDrivers: { value: string; label: string }[]; mailSchemes: { value: string; label: string }[] };
    settings: {
        general: { app_name: string; default_eula?: string };
        mail: Record<string, string | number | null>;
        storage: Record<string, string | boolean | null>;
        warranty: { enabled: boolean; recipients: string[]; lead_days: string[] };
        alerts: AlertValues;
        auth: Record<string, string | boolean | null>;
    };
}

export default function Settings({ t, options, settings }: Props) {
    return (
        <AppLayout title="Settings" breadcrumbs={[{ label: 'Settings' }]}
            actions={<Button asChild variant="outline"><Link href="/app/groups">Groups</Link></Button>}>
            <Tabs
                className="gap-4"
                listLabel="Settings sections"
                defaultValue="general"
                items={[
                    { value: 'general', label: t.general.title },
                    { value: 'mail', label: t.mail.title },
                    { value: 'storage', label: t.storage.title },
                    { value: 'warranty', label: t.warranty.title },
                    { value: 'alerts', label: t.alerts.title },
                    { value: 'auth', label: t.auth.title },
                ]}
                panels={{
                    general: <GeneralTab t={t} values={settings.general} />,
                    mail: <MailTab t={t} values={settings.mail} drivers={options.mailDrivers} schemes={options.mailSchemes} />,
                    storage: <StorageTab t={t} values={settings.storage} />,
                    warranty: <WarrantyTab t={t} values={settings.warranty} />,
                    alerts: <AlertsTab t={t} values={settings.alerts} />,
                    auth: <AuthTab t={t} values={settings.auth} />,
                }}
            />
        </AppLayout>
    );
}

import { Link } from '@inertiajs/react';
import { t } from '@/lib/i18n';
import { Button, Tabs } from '@noix-dev/brix-react';
import AppLayout from '@/layouts/app-layout';
import { GeneralTab } from './tabs/general-tab';
import { MailTab } from './tabs/mail-tab';
import { StorageTab } from './tabs/storage-tab';
import { WarrantyTab } from './tabs/warranty-tab';
import { AuthTab } from './tabs/auth-tab';
import { AlertsTab, type AlertValues } from './tabs/alerts-tab';

interface Props {
    options: { mailDrivers: { value: string; label: string }[]; mailSchemes: { value: string; label: string }[] };
    settings: {
        general: { app_name: string; default_eula?: string; default_locale?: string };
        mail: Record<string, string | number | null>;
        storage: Record<string, string | boolean | null>;
        warranty: { enabled: boolean; recipients: string[]; lead_days: string[] };
        alerts: AlertValues;
        auth: Record<string, string | boolean | null>;
    };
}

export default function Settings({ options, settings }: Props) {
    return (
        <AppLayout title={t('nav.item.settings')} breadcrumbs={[{ label: t('nav.item.settings') }]}
            actions={<Button asChild variant="outline"><Link href="/app/groups">{t('nav.item.groups')}</Link></Button>}>
            <Tabs
                className="gap-4"
                listLabel={t('settings.sections')}
                defaultValue="general"
                items={[
                    { value: 'general', label: t('settings.general.title') },
                    { value: 'mail', label: t('settings.mail.title') },
                    { value: 'storage', label: t('settings.storage.title') },
                    { value: 'warranty', label: t('settings.warranty.title') },
                    { value: 'alerts', label: t('settings.alerts.title') },
                    { value: 'auth', label: t('settings.auth.title') },
                ]}
                panels={{
                    general: <GeneralTab values={settings.general} />,
                    mail: <MailTab values={settings.mail} drivers={options.mailDrivers} schemes={options.mailSchemes} />,
                    storage: <StorageTab values={settings.storage} />,
                    warranty: <WarrantyTab values={settings.warranty} />,
                    alerts: <AlertsTab values={settings.alerts} />,
                    auth: <AuthTab values={settings.auth} />,
                }}
            />
        </AppLayout>
    );
}

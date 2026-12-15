import { Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Button, EmptyState } from '@noix-dev/brix-react';
import { t } from '@/lib/i18n';

export default function Forbidden() {
    return (
        <AppLayout title={t('errors.forbidden.title')} breadcrumbs={[{ label: t('errors.forbidden.title') }]}>
            <EmptyState
                variant="no-access"
                size="page"
                titleAs="h2"
                title={t('errors.forbidden.heading')}
                description={t('errors.forbidden.description')}
                actions={<Button asChild><Link href="/app">{t('errors.forbidden.back')}</Link></Button>}
            />
        </AppLayout>
    );
}

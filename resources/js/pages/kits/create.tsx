import AppLayout from '@/layouts/app-layout';
import { KitForm, type KitOptions } from './kit-form';
import { t } from '@/lib/i18n';

export default function CreateKit(options: KitOptions) {
    return (
        <AppLayout title={t('kits.new')} breadcrumbs={[{ label: t('nav.item.kits'), href: '/app/kits' }, { label: t('common.new') }]}>
            <KitForm options={options} submitUrl="/app/kits" method="post" />
        </AppLayout>
    );
}

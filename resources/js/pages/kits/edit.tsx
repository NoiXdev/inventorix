import AppLayout from '@/layouts/app-layout';
import { KitForm, type KitInitial, type KitOptions } from './kit-form';
import { t } from '@/lib/i18n';

export default function EditKit({ kit, ...options }: KitOptions & { kit: KitInitial }) {
    return (
        <AppLayout title={t('kits.edit_title')} breadcrumbs={[{ label: t('nav.item.kits'), href: '/app/kits' }, { label: kit.name }]}>
            <KitForm initial={kit} options={options} submitUrl={`/app/kits/${kit.id}`} method="put" />
        </AppLayout>
    );
}

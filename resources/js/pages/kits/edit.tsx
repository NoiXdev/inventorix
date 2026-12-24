import { KitForm, type KitInitial, type KitOptions } from './kit-form';
import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';

export default function EditKit({ kit, ...options }: KitOptions & { kit: KitInitial }) {
    const show = `/app/kits/${kit.id}`;
    const eyebrow = useRecordEyebrow(kit.name, show);
    return (
        <KitForm
            title={t('kits.edit_title')}
            breadcrumbs={[{ label: t('nav.item.kits'), href: '/app/kits' }, { label: kit.name }]}
            eyebrow={eyebrow}
            cancelHref={show}
            initial={kit}
            options={options}
            submitUrl={show}
            method="put"
        />
    );
}

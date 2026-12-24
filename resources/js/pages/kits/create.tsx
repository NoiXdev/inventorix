import { KitForm, type KitOptions } from './kit-form';
import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';

export default function CreateKit(options: KitOptions) {
    const eyebrow = useRecordEyebrow();
    return (
        <KitForm
            title={t('kits.new')}
            breadcrumbs={[{ label: t('nav.item.kits'), href: '/app/kits' }, { label: t('common.new') }]}
            eyebrow={eyebrow}
            cancelHref="/app/kits"
            options={options}
            submitUrl="/app/kits"
            method="post"
        />
    );
}

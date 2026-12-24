import { ComponentForm, type ComponentOptions } from './component-form';
import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';

export default function CreateComponent(options: ComponentOptions) {
    const eyebrow = useRecordEyebrow();
    return (
        <ComponentForm
            title={t('components.new')}
            breadcrumbs={[{ label: t('components.title'), href: '/app/components' }, { label: t('common.new') }]}
            eyebrow={eyebrow}
            cancelHref="/app/components"
            options={options}
            submitUrl="/app/components"
            method="post"
        />
    );
}

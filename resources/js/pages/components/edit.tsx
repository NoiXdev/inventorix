import { ComponentForm, type ComponentInitial, type ComponentOptions } from './component-form';
import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';

export default function EditComponent({ component, ...options }: ComponentOptions & { component: ComponentInitial }) {
    const show = `/app/components/${component.id}`;
    const eyebrow = useRecordEyebrow(component.name, show);
    return (
        <ComponentForm
            title={t('components.edit_title')}
            breadcrumbs={[{ label: t('components.title'), href: '/app/components' }, { label: component.name ?? t('components.singular') }]}
            eyebrow={eyebrow}
            cancelHref={show}
            initial={component}
            options={options}
            submitUrl={show}
            method="put"
        />
    );
}

import AppLayout from '@/layouts/app-layout';
import { ComponentForm, type ComponentInitial, type ComponentOptions } from './component-form';
import { t } from '@/lib/i18n';

export default function EditComponent({ component, ...options }: ComponentOptions & { component: ComponentInitial }) {
    return (
        <AppLayout title={t('components.edit_title')} breadcrumbs={[{ label: t('components.title'), href: '/app/components' }, { label: component.name ?? t('components.singular') }]}>
            <ComponentForm initial={component} options={options} submitUrl={`/app/components/${component.id}`} method="put" />
        </AppLayout>
    );
}
